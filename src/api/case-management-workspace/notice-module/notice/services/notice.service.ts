import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { plainToInstance } from 'class-transformer';
import { CreateNoticeDto } from '../dto/create-notice.dto';
import { NoticeMappingEntity } from '../entities/notice-mapping.entity';
import { NoticeSubmissionsParamDto } from '../dto/notice-submission-param.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { validateOrReject, ValidationError } from 'class-validator';
import { ModuleType } from 'src/constants/enums/form-fields.enum';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';
import { FormSubmissionRolloverService } from 'src/api/form-submission-module/form-submission-roll-over/services/form-submission-rollover.service';
import { FormSubmissionAttachmentService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-attachments.service';
import { FormSubmissionUtilService } from 'src/api/form-submission-module/form-submission-utils/services/form-submission-util.service';
import { FormFieldSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-field-submission.entity';
import { FormSubmissionEntity } from 'src/api/form-submission-module/form-submission/entities/form-submission.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseFormSubmissionListDto } from 'src/api/form-submission-module/form-submission/dto/submitted-forms/case-form-submissions-list.dto';
import { transformSubmissionsToTabularData } from 'src/api/form-submission-module/form-submission/utils/transform-form-submission.util';

@Injectable()
export class NoticeService {
  private readonly logger = new Logger(NoticeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formSubmissionUtilService: FormSubmissionUtilService,
    private readonly formSubmissionRolloverService: FormSubmissionRolloverService,
    private readonly formSubmissionAttachmentService: FormSubmissionAttachmentService,
  ) {}

  async createNoticeSubmission(
    tenantConnection: DataSource,
    createNoticeBody: any,
    attachments: Express.Multer.File[] = [],
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const createNotice: CreateNoticeDto = plainToInstance(CreateNoticeDto, {
        case_id: createNoticeBody.case_id,
        form_id: createNoticeBody.form_id,
        formFields: JSON.parse(createNoticeBody.formFields ?? '[]'),
      });

      await validateOrReject(createNotice);

      const noticeMappingRepository =
        queryRunner.manager.getRepository(NoticeMappingEntity);
      const formSubmissionRepository =
        queryRunner.manager.getRepository(FormSubmissionEntity);
      const formFieldSubmissionRepository = queryRunner.manager.getRepository(
        FormFieldSubmissionEntity,
      );

      const noticeForm =
        await this.formSubmissionUtilService.loadFormForValidation(
          queryRunner.manager,
          createNotice.form_id,
        );

      const validatedMap =
        await this.formSubmissionUtilService.validateFormSubmission(
          noticeForm,
          createNotice.formFields,
        );

      const noticeResult = await noticeMappingRepository.insert({
        case_id: createNotice.case_id ?? null,
        form_id: createNotice.form_id,
        created: { id: user.id },
      });

      const noticeMappingId = noticeResult.identifiers[0].id;
      const formSubmissionResult = await formSubmissionRepository.insert({
        module_type: ModuleType.NOTICE,
        case_id: createNotice.case_id ?? null,
        form_id: createNotice.form_id,
        notice_mapping_id: noticeMappingId,
        submitted_by: user.id,
      });
      const formSubmissionId = formSubmissionResult.identifiers[0].id;

      const insertPayload = createNotice.formFields.map((field) => ({
        form_submission_id: formSubmissionId,
        form_field_id: field.form_field_id,
        submitted_by: user.id,
        ...validatedMap.get(field.form_field_id),
      }));

      const formFieldSubmissionResult =
        await formFieldSubmissionRepository.insert(insertPayload);

      await this.formSubmissionRolloverService.applyRollOverValuesFromSubmittedFormFields(
        {
          queryRunnerManager: queryRunner.manager,
          caseId: createNotice.case_id ?? null,
          moduleType: ModuleType.NOTICE,
          sourceFormSubmissionId: formSubmissionId,
          submittedFormFields: createNotice.formFields,
          createdById: user.id,
        },
      );

      if (attachments?.length) {
        const fieldIdToSubmissionId: Record<string, string> = {};
        formFieldSubmissionResult.identifiers.forEach((idObj, idx) => {
          fieldIdToSubmissionId[insertPayload[idx].form_field_id] = idObj.id;
        });

        await this.formSubmissionAttachmentService.processFormAttachments(
          createNotice.formFields,
          attachments,
          createNotice.case_id,
          fieldIdToSubmissionId,
          queryRunner.manager,
          user.id,
        );
      }

      await queryRunner.commitTransaction();
      return {
        message: 'Notice submitted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error submitting Notice', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Failed to submit Notice');
    } finally {
      await queryRunner.release();
    }
  }

  async getNoticeSubmissions(
    tenantConnection: DataSource,
    queryParam: NoticeSubmissionsParamDto,
  ): Promise<OffsetPaginatedDto<CaseFormSubmissionListDto>> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );

      const formSubmissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );

      const formQuery = await formRepository
        .createQueryBuilder('form')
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
          'form.id',
          'form.name',
          'pages.id',
          'formFields.id',
          'formFields.name',
          'formFields.sequence_order',
          'field.type',
          'options.id',
          'options.name',
        ])
        .where('form.id = :formId', { formId: queryParam.formId })
        .addOrderBy('formFields.sequence_order', 'ASC')
        .getOne();

      const submissionQuery = await formSubmissionRepository
        .createQueryBuilder('formSubmission')
        .leftJoinAndSelect(
          'formSubmission.form_field_submission',
          'form_field_submission',
        )
        .leftJoinAndSelect(
          'form_field_submission.form_field_submission_attachments',
          'form_field_submission_attachments',
        )
        .select([
          'formSubmission.id',
          'formSubmission.notice_mapping_id',
          'formSubmission.created_at',
          'form_field_submission.id',
          'form_field_submission.form_field_id',
          'form_field_submission.rawValue',
          'form_field_submission_attachments.id',
          'form_field_submission_attachments.filename',
        ])
        .where('formSubmission.module_type = :moduleType', {
          moduleType: ModuleType.NOTICE,
        })
        .orderBy('formSubmission.created_at', 'DESC');

      if (queryParam.caseId) {
        submissionQuery.andWhere('formSubmission.case_id = :caseId', {
          caseId: queryParam.caseId,
        });
      }
      if (queryParam.q) {
        const searchFields = ['formFields.name', 'options.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        submissionQuery.andWhere(`(${searchQuery})`, {
          q: `%${queryParam.q}%`,
        });
      }

      const [formSubmissionList, metaDto] =
        await applyPaginationAndColumns<FormSubmissionEntity>(
          submissionQuery,
          queryParam,
          'formSubmission',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      this.logger.debug(
        'formSubmissionList :',
        JSON.stringify(formSubmissionList, null, 2),
      );

      const tabularResult = transformSubmissionsToTabularData(
        formQuery,
        formSubmissionList,
      );

      return new OffsetPaginatedDto(
        [
          plainToInstance(CaseFormSubmissionListDto, tabularResult, {
            excludeExtraneousValues: true,
          }),
        ],
        metaDto,
      );
    } catch (error) {
      logError('Error fetching case form submissions', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch case form submissions',
      );
    }
  }
}
