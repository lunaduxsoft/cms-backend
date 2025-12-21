import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { FormSubmissionTransformer } from '../transformer-service/form-submission-transformer.service';
import { GetCaseFormSubmissionsParamDto } from '../../dto/submitted-forms/case-form-submissions-params.dto';
import { CaseFormSubmissionListDto } from '../../dto/submitted-forms/case-form-submissions-list.dto';
import { FormSubmissionEntity } from '../../entities/form-submission.entity';
import { transformSubmissionsToTabularData } from '../../utils/transform-form-submission.util';
import { FormFieldSubmissionEntity } from '../../entities/form-field-submission.entity';
import { IndividualFormSubmissionDto } from '../../dto/submitted-forms/individual-form-submission.dto';
import { CaseFormMappingEntity } from 'src/api/case-management/case/entities/case-form-mapping.entity';
import { GetCaseSubFormSubmissionsParamDto } from '../../dto/submitted-forms/case-sub-form-submissions-params.dto';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';

@Injectable()
export class FormSubmissionFetcherService {
  private readonly logger = new Logger(FormSubmissionFetcherService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formSubmissionTransformer: FormSubmissionTransformer,
  ) {}

  async getCaseFormSubmissions(
    tenantConnection: DataSource,
    queryParam: GetCaseFormSubmissionsParamDto,
  ): Promise<OffsetPaginatedDto<CaseFormSubmissionListDto>> {
    try {
      const caseFormMappingRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseFormMappingEntity,
      );

      const formSubmissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );

      const form = await caseFormMappingRepository
        .createQueryBuilder('caseFormMapping')
        .leftJoinAndSelect('caseFormMapping.form', 'form')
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
          'caseFormMapping.id',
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
        .where('caseFormMapping.id = :caseFormMappingId', {
          caseFormMappingId: queryParam.caseFormMappingId,
        })
        .orderBy('formFields.sequence_order', 'ASC')
        .getOne();

      const query = await formSubmissionRepository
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
          'formSubmission.created_at',
          'form_field_submission.id',
          'form_field_submission.form_field_id',
          'form_field_submission.rawValue',
          'form_field_submission_attachments.id',
          'form_field_submission_attachments.filename',
        ])
        .where('formSubmission.case_form_mapping_id = :caseFormMappingId', {
          caseFormMappingId: queryParam.caseFormMappingId,
        })
        .addOrderBy('formSubmission.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['formFields.name', 'options.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [formSubmissionList, metaDto] =
        await applyPaginationAndColumns<FormSubmissionEntity>(
          query,
          queryParam,
          'formSubmission',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      const tabularResult = transformSubmissionsToTabularData(
        form.form,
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

  async getCaseSubFormSubmissions(
    tenantConnection: DataSource,
    queryParam: GetCaseSubFormSubmissionsParamDto,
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

      const form = await formRepository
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
        .where('form.id = :formId', {
          formId: queryParam.formId,
        })
        .orderBy('formFields.sequence_order', 'ASC')
        .getOne();

      const query = await formSubmissionRepository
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
          'formSubmission.created_at',
          'form_field_submission.id',
          'form_field_submission.form_field_id',
          'form_field_submission.rawValue',
          'form_field_submission_attachments.id',
          'form_field_submission_attachments.filename',
        ])
        .where('formSubmission.case_id = :caseId', {
          caseId: queryParam.caseId,
        })
        .andWhere('formSubmission.form_id = :formId', {
          formId: queryParam.formId,
        })
        .addOrderBy('formSubmission.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['formFields.name', 'options.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [formSubmissionList, metaDto] =
        await applyPaginationAndColumns<FormSubmissionEntity>(
          query,
          queryParam,
          'formSubmission',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      const tabularResult = transformSubmissionsToTabularData(
        form,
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

  async getFormFieldRawValue(
    tenantConnection: DataSource,
    copyFromFieldId: Uuid,
  ): Promise<any> {
    try {
      const formFieldSubmissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldSubmissionEntity,
        );
      const formFieldSubmission = await formFieldSubmissionRepository
        .createQueryBuilder('ffs')
        .innerJoin('ffs.form_submission', 'fs')
        .innerJoin('fs.case_form_mapping', 'cfm')
        .innerJoin('cfm.case_form_type_mapping', 'cftm')
        .where('ffs.form_field_id = :copyFromFieldId', { copyFromFieldId })
        .orderBy('fs.created_at', 'DESC') // get latest submission
        .select(['ffs.rawValue'])
        .limit(1)
        .getOne();

      return formFieldSubmission?.rawValue ?? null;
    } catch (error) {
      logError('Error retrieving copyfrom form field', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retrieve copyfrom form field',
      );
    }
  }

  async getFormSubmissionById(
    tenantConnection: DataSource,
    formSubmissionId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formSubmissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormSubmissionEntity,
      );

      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const userGroup = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.groups', 'group')
        .where('user.id = :userId', { userId: user.id })
        .select(['user.id', 'group.id'])
        .getMany();

      const groupIds = userGroup.flatMap((user) =>
        user.groups.map((group) => group.id),
      );

      if (groupIds.length === 0) {
        throw new BadRequestException(
          'This user does not belong to any group. Please get in touch with your admin to resolve this issue.',
        );
      }

      const formSubmission = await formSubmissionRepository
        .createQueryBuilder('form_submission')
        .leftJoinAndSelect(
          'form_submission.form_field_submission',
          'form_field_submission',
        )
        .leftJoinAndSelect(
          'form_field_submission.form_field_submission_attachments',
          'form_field_submission_attachments',
        )
        .leftJoinAndSelect('form_submission.form', 'form')
        .leftJoinAndSelect('form.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect(
          'field.options',
          'options',
          'options.is_active = :isActive',
          { isActive: true },
        )
        .leftJoinAndSelect(
          'formFields.form_field_dependency',
          'form_field_dependency',
        )
        .leftJoinAndSelect(
          'formFields.form_field_copy_down_to',
          'form_field_copy_down_to',
        )
        .leftJoinAndSelect(
          'formFields.permissions',
          'permissions',
          'permissions.group_id IN (:...groupIds)',
          { groupIds: groupIds },
        )
        .leftJoinAndSelect('permissions.group', 'permissionGroup')
        .select([
          'form_submission.id',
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
          'pages.id',
          'pages.name',
          'pages.sequence_order',
          'pages.description',
          'formFields.id',
          'formFields.sequence_order',
          'formFields.name',
          'formFields.tooltip',
          'formFields.isQuickAddEnabled',
          'formFields.validation_rules',
          'formFields.subform_configuration',
          'formFields.default_value',
          'field.id',
          'field.name',
          'field.type',
          'options.id',
          'options.name',
          'permissions.permission',
          'permissionGroup.name',
          'form_field_dependency.id',
          'form_field_dependency.control_field_id',
          'form_field_dependency.dependent_field_id',
          'form_field_dependency.trigger_operator',
          'form_field_dependency.trigger_value',
          'form_field_dependency.set_value',
          'form_field_dependency.is_mandatory',
          'form_field_copy_down_to.id',
          'form_field_copy_down_to.copy_from_form_id',
          'form_field_copy_down_to.copy_from_field_id',
          'form_field_copy_down_to.copy_to_field_id',
          'form_field_copy_down_to.rules',
          'form_field_copy_down_to.value',
          'form_field_copy_down_to.stop_type',
        ])
        .where('form_submission.id = :id', {
          id: formSubmissionId,
        })
        .orderBy('pages.sequence_order', 'ASC')
        .addOrderBy('formFields.sequence_order', 'ASC')
        .getOne();

      if (!formSubmission) throw new NotFoundException('Form does not exist');

      const transformedFormSubmission =
        this.formSubmissionTransformer.mapFormSubmission(formSubmission);

      return {
        data: plainToInstance(
          IndividualFormSubmissionDto,
          transformedFormSubmission,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      logError('Error retrieving submitted record', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve submitted record',
          );
    }
  }
}
