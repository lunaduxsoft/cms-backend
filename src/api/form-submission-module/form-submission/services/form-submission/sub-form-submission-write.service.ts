import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateSubFormSubmissionMultipartDto } from '../../dto/sub-form-submission/create-sub-form-submission-multipart.dto';
import { CreateSubFormSubmissionDto } from '../../dto/sub-form-submission/create-sub-form-submission.dto';
import { FormFieldSubmissionEntity } from '../../entities/form-field-submission.entity';
import { FormSubmissionEntity } from '../../entities/form-submission.entity';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class SubFormSubmissionWriteService {
  private readonly logger = new Logger(SubFormSubmissionWriteService.name);

  constructor(
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formFieldSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  async submitSubform(
    tenantConnection: DataSource,
    subFormSubmissionMultipart: CreateSubFormSubmissionMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formSubmissionRepository =
        queryRunner.manager.getRepository(FormSubmissionEntity);

      const formFieldSubmissionRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionEntity,
      );

      const subFormSubmission = plainToInstance(CreateSubFormSubmissionDto, {
        case_id: subFormSubmissionMultipart.case_id,
        form_id: subFormSubmissionMultipart.form_id,
        formFields: JSON.parse(subFormSubmissionMultipart.formFields ?? '[]'),
      });

      await validateOrReject(subFormSubmission);

      const caseForm =
        await this.formSubmissionUtilService.loadFormForValidation(
          queryRunner.manager,
          subFormSubmission.form_id,
        );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          caseForm,
          subFormSubmission.formFields,
        );

      const formSubmissionResult = await formSubmissionRepository.insert({
        case_id: subFormSubmission.case_id,
        module_type: ModuleType.CASE,
        form_id: subFormSubmission.form_id,
        case_form_mapping_id: null,
        investigation_mapping_id: null,
        notice_mapping_id: null,
        submitted_by: user.id,
      });

      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = subFormSubmission.formFields.map((field) => ({
        form_submission_id: formSubmissionId,
        form_field_id: field.form_field_id,
        submitted_by: user.id,
        ...validatedMap.get(field.form_field_id),
      }));

      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayload);

      await this.formFieldSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
        {
          queryRunnerManager: queryRunner.manager,
          caseId: subFormSubmission.case_id,
          moduleType: ModuleType.CASE,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields: subFormSubmission.formFields,
          createdById: user.id,
        },
      );

      if (attachments?.length) {
        const uploadedFileNames = new Set(
          attachments.map((a) => a.originalname),
        );
        const expectedFileNames = new Set(
          subFormSubmission.formFields.flatMap((f) => f.filenames ?? []),
        );

        uploadedFileNames.forEach((name) => {
          if (!expectedFileNames.has(name)) {
            throw new BadRequestException(`Missing attachment: ${name}`);
          }
        });

        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          const fieldId = insertPayload[idx].form_field_id;
          const hasFiles = subFormSubmission.formFields.some(
            (f) => f.form_field_id === fieldId && f.filenames?.length,
          );

          if (hasFiles) {
            fieldIdToSubmissionId[fieldId] = idObj.id;
          }
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          subFormSubmission.formFields,
          attachments,
          subFormSubmission.case_id,
          fieldIdToSubmissionId,
          queryRunner.manager,
          user.id,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Sub Form submitted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error Submitting Sub Form', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to submit sub form');
    } finally {
      await queryRunner.release();
    }
  }
}
