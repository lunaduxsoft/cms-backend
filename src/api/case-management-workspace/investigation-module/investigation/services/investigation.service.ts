import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { CreateInvestigationDto } from '../dto/create-investigation.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { InvestigationMappingEntity } from '../entities/investigation-mapping.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { validateOrReject, ValidationError } from 'class-validator';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { GetFormSubmissionsParamDto } from 'src/api/form-utils/dto/get-form-submissions-param.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CreateInvestigationMultipartDto } from '../dto/create-investigation-multipart.dto';

@Injectable()
export class InvestigationService {
  private readonly logger = new Logger(InvestigationService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
    private readonly formSubmissionRolloverService: FormSubmissionRolloverService,
  ) {}

  async createInvestigationSubmission(
    tenantConnection: DataSource,
    createInvestigationBody: CreateInvestigationMultipartDto,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const createInvestigation: CreateInvestigationDto = plainToInstance(
        CreateInvestigationDto,
        {
          case_id: createInvestigationBody.case_id,
          form_id: createInvestigationBody.form_id,
          formFields: JSON.parse(createInvestigationBody.formFields ?? '[]'),
        },
      );

      await validateOrReject(createInvestigation);

      const uploadedFileNames = new Set(attachments.map((a) => a.originalname));
      const expectedFileNames = new Set(
        createInvestigation.formFields.flatMap((f) => f.filenames ?? []),
      );

      uploadedFileNames.forEach((name) => {
        if (!expectedFileNames.has(name)) {
          throw new BadRequestException(`Missing attachment: ${name}`);
        }
      });

      const investigationMappingRepository = queryRunner.manager.getRepository(
        InvestigationMappingEntity,
      );

      const formSubmissionRepository =
        queryRunner.manager.getRepository(FormSubmissionEntity);

      const formFieldSubmissionRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionEntity,
      );

      const investigationForm =
        await this.formSubmissionUtilService.loadFormForValidation(
          queryRunner.manager,
          createInvestigation.form_id,
        );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          investigationForm,
          createInvestigation.formFields,
        );

      const investigationResult = await investigationMappingRepository.insert({
        case_id: createInvestigation.case_id,
        form_id: createInvestigation.form_id,
        created: { id: user.id },
      });

      const formSubmissionResult = await formSubmissionRepository.insert({
        case_id: createInvestigation.case_id,
        form_id: createInvestigation.form_id,
        module_type: ModuleType.INVESTIGATION,
        investigation_mapping_id: investigationResult.identifiers[0].id,
        submitted_by: user.id,
      });
      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayloads = createInvestigation.formFields.map((field) => ({
        form_submission_id: formSubmissionId,
        form_field_id: field.form_field_id,
        submitted_by: user.id,
        ...validatedMap.get(field.form_field_id),
      }));

      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayloads);

      await this.formSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
        {
          queryRunnerManager: queryRunner.manager,
          caseId: createInvestigation.case_id,
          moduleType: ModuleType.CASE,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields: createInvestigation.formFields,
          createdById: user.id,
        },
      );

      if (attachments?.length) {
        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          fieldIdToSubmissionId[insertPayloads[idx].form_field_id] = idObj.id;
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          createInvestigation.formFields,
          attachments,
          createInvestigation.case_id,
          fieldIdToSubmissionId,
          queryRunner.manager,
          user.id,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Investigation submitted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error submitting Investigation', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Failed to submit Investigation');
    } finally {
      await queryRunner.release();
    }
  }

  async getInvestigationSubmission(
    tenantConnection: DataSource,
    queryParam: GetFormSubmissionsParamDto,
  ): Promise<CommonResponseDto> {
    try {
      const formSubmissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );
      const formSubmissions = await formSubmissionRepository
        .createQueryBuilder('formSubmission')
        .leftJoinAndSelect(
          'formSubmission.form_field_submission',
          'form_field_submission',
        )
        .leftJoinAndSelect(
          'form_field_submission.form_field_submission_attachments',
          'form_field_submission_attachments',
        )
        .leftJoinAndSelect(
          'formSubmission.investigation_mapping',
          'investigation_mapping',
        )
        .leftJoinAndSelect('formSubmission.form', 'form')
        .leftJoinAndSelect('form.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect(
          'field.options',
          'options',
          'options.is_active = :isActive',
          { isActive: true },
        )
        .select([
          'formSubmission.id',
          'investigation_mapping.id',
          'form_field_submission.id',
          'form_field_submission.form_field_id',
          'form_field_submission.rawValue',
          'form_field_submission_attachments.id',
          'form_field_submission_attachments.form_field_submission_id',
          'form_field_submission_attachments.filename',
          'form_field_submission_attachments.key',
          'form_field_submission_attachments.mimetype',
          'form.id',
          'form.name',
          'form.description',
          'pages.name',
          'pages.description',
          'formFields.name',
          'formFields.sequence_order',
          'formFields.tooltip',
          'formFields.default_value',
          'formFields.validation_rules',
          'formFields.subform_configuration',
          'field.type',
          'options.id',
          'options.name',
        ])
        .where('formSubmission.case_id = :caseId', {
          caseId: queryParam.caseId,
        })
        .andWhere('formSubmission.module_type = :moduleType', {
          moduleType: ModuleType.INVESTIGATION,
        })
        .orderBy('formFields.sequence_order', 'ASC')
        .getOne();

      if (!formSubmissions) {
        throw new NotFoundException('No Form Submissions found');
      }

      return {
        data: formSubmissions,
      };
    } catch (error) {
      this.logger.error(`Error fetching form submissions `, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive form submissions',
          );
    }
  }

  async deleteInvestigationSubmission(
    tenantConnection: DataSource,
    investigationMappingId: Uuid,
  ) {
    try {
      const investigationMappingRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationMappingEntity,
        );
      const result = await investigationMappingRepository.delete(
        investigationMappingId,
      );

      if (result.affected === 0) {
        throw new NotFoundException(
          'Investigation Submission does not exist or already deleted',
        );
      }
      return { message: 'Investigation Submission deleted successfully' };
    } catch (error) {
      logError(
        `Error Deleting Investigation Submission with ID ${investigationMappingId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete Investigation Submission',
          );
    }
  }
}
