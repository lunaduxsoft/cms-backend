import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { FormFieldValueDto } from '../../dto/form-field-submission/form-field-value.dto';
import { FormFieldSubmissionEntity } from '../../entities/form-field-submission.entity';
import { FormSubmissionEntity } from '../../entities/form-submission.entity';
import { Uuid } from 'src/common/types/common.type';
import { FormFetcherService } from '../fetcher service/form-fetcher.service';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CreateFormSubmissionMultipartDto } from '../../dto/form-submission/create-form-submission-multipart.dto';
import { CreateFormSubmissionDto } from '../../dto/form-submission/create-form-submission.dto';
import { CreateFormFieldSubmissionDto } from '../../dto/form-field-submission/create-form-field-submission.dto';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class FormSubmissionWriteService {
  private readonly logger = new Logger(FormSubmissionWriteService.name);

  constructor(
    private readonly formFetcherService: FormFetcherService,
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formFieldSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  async submitFormForCaseCreation(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
    formId: Uuid,
    caseFormMappingId: Uuid,
    is_quick_add: boolean,
    submittedFormFields: CreateFormFieldSubmissionDto[],
    attachments: Express.Multer.File[] = [],
    userId: Uuid,
  ) {
    try {
      const formSubmissionRepository =
        queryRunnerManager.getRepository(FormSubmissionEntity);

      const formFieldSubmissionRepository = queryRunnerManager.getRepository(
        FormFieldSubmissionEntity,
      );

      const formFieldRepository =
        queryRunnerManager.getRepository(FormFieldEntity);

      let validatedMap: Map<Uuid, FormFieldValueDto>;

      if (is_quick_add) {
        const submittedFieldIds = submittedFormFields.map(
          (f) => f.form_field_id,
        );

        const formFields = await formFieldRepository
          .createQueryBuilder('formFields')
          .leftJoinAndSelect('formFields.field', 'field')
          .leftJoinAndSelect(
            'field.options',
            'options',
            'options.is_active = :isActive',
            { isActive: true },
          )
          .leftJoinAndSelect(
            'formFields.form_field_copy_down_from',
            'form_field_copy_down_from',
            'form_field_copy_down_from.is_roll_over = :isRollOver AND form_field_copy_down_from.is_active = true',
            { isRollOver: true },
          )
          .select([
            'formFields.id',
            'formFields.name',
            'formFields.validation_rules',
            'field.type',
            'options.id',
            'options.name',
          ])
          .where('formFields.id IN (:...submittedFieldIds)', {
            submittedFieldIds,
          })
          .getMany();

        validatedMap =
          await this.formSubmissionUtilService.validateFormFieldsSubmission(
            formFields,
            submittedFormFields,
          );
      } else {
        const caseForm =
          await this.formSubmissionUtilService.loadFormForValidation(
            queryRunnerManager,
            formId,
          );

        validatedMap =
          await this.formSubmissionUtilService.validateFormSubmission(
            caseForm,
            submittedFormFields,
          );
      }

      const formSubmissionResult = await formSubmissionRepository.insert({
        case_id: caseId,
        module_type: ModuleType.CASE,
        form_id: formId,
        case_form_mapping_id: caseFormMappingId,
        investigation_mapping_id: null,
        notice_mapping_id: null,
        submitted_by: userId,
      });
      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = [];

      for (const formField of submittedFormFields) {
        const validated = validatedMap.get(formField.form_field_id);

        insertPayload.push({
          form_submission_id: formSubmissionId,
          form_field_id: formField.form_field_id,
          submitted_by: userId,
          ...validated,
        });
      }
      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayload);

      await this.formFieldSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
        {
          queryRunnerManager,
          caseId,
          moduleType: ModuleType.CASE,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields,
          createdById: userId,
        },
      );

      if (attachments?.length) {
        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          const fieldId = insertPayload[idx].form_field_id;
          const hasFiles = submittedFormFields.some(
            (f) => f.form_field_id === fieldId && f.filenames?.length,
          );

          if (hasFiles) {
            fieldIdToSubmissionId[fieldId] = idObj.id;
          }
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          submittedFormFields,
          attachments,
          caseId,
          fieldIdToSubmissionId,
          queryRunnerManager,
          userId,
        );
      }
    } catch (error) {
      logError('Error Submitting Form', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Failed to submit form');
    }
  }

  async submitCaseFormByFormMapping(
    tenantConnection: DataSource,
    formSubmissionBody: CreateFormSubmissionMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formSubmissionRepository =
        queryRunner.manager.getRepository(FormSubmissionEntity);

      const formFieldSubmissionRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionEntity,
      );

      const createFormSubmission = plainToInstance(CreateFormSubmissionDto, {
        case_id: formSubmissionBody.case_id,
        case_form_mapping_id: formSubmissionBody.case_form_mapping_id,
        formFields: JSON.parse(formSubmissionBody.formFields ?? '[]'),
        subFormSubmissions: formSubmissionBody.subFormSubmissions
          ? JSON.parse(formSubmissionBody.subFormSubmissions)
          : null,
      });

      await validateOrReject(createFormSubmission);

      const caseForm = await this.formFetcherService.loadCaseFormForValidation(
        queryRunner.manager,
        createFormSubmission.case_form_mapping_id,
      );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          caseForm.form,
          createFormSubmission.formFields,
        );

      const formSubmissionResult = await formSubmissionRepository.insert({
        case_id: createFormSubmission.case_id,
        module_type: ModuleType.CASE,
        form_id: caseForm.form.id,
        case_form_mapping_id: createFormSubmission.case_form_mapping_id,
        submitted_by: user.id,
      });

      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = createFormSubmission.formFields.map((field) => ({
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
          caseId: createFormSubmission.case_id,
          moduleType: ModuleType.CASE,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields: createFormSubmission.formFields,
          createdById: user.id,
        },
      );

      if (attachments?.length) {
        const uploadedFileNames = new Set(
          attachments.map((a) => a.originalname),
        );
        const expectedFileNames = new Set(
          createFormSubmission.formFields.flatMap((f) => f.filenames ?? []),
        );

        uploadedFileNames.forEach((name) => {
          if (!expectedFileNames.has(name)) {
            throw new BadRequestException(`Missing attachment: ${name}`);
          }
        });

        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          const fieldId = insertPayload[idx].form_field_id;
          const hasFiles = createFormSubmission.formFields.some(
            (f) => f.form_field_id === fieldId && f.filenames?.length,
          );

          if (hasFiles) {
            fieldIdToSubmissionId[fieldId] = idObj.id;
          }
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          createFormSubmission.formFields,
          attachments,
          createFormSubmission.case_id,
          fieldIdToSubmissionId,
          queryRunner.manager,
          user.id,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Form submitted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error Submitting case form', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to submit case form');
    } finally {
      await queryRunner.release();
    }
  }
}
