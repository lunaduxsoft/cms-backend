import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Logger } from '@nestjs/common/services/logger.service';
import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { ConstraintType } from 'src/constants/enums/permission.enums';
import { FormSubmissionFetcherService } from './form-submission-fetcher.service';
import { CaseFormMappingDto } from '../../dto/form-metadata/case-form-mapping.dto';
import { CaseFormMappingEntity } from 'src/api/case-management/case/entities/case-form-mapping.entity';
import { RolePermissionConstraintEntity } from 'src/api/teams/permission/entities/role-permission-constraint.entity';

@Injectable()
export class FormFetcherService {
  private readonly logger = new Logger(FormFetcherService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly formSubmissionFetcherService: FormSubmissionFetcherService,
  ) {}

  async loadCaseFormMapping(
    tenantConnection: DataSource,
    caseFormTypeMappingId: Uuid,
    formTypeId: Uuid,
    userId: Uuid,
  ): Promise<CaseFormMappingDto[]> {
    try {
      const caseFormMappingRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseFormMappingEntity,
      );

      const constraintRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RolePermissionConstraintEntity,
      );

      const isFormTypeAllowed = await constraintRepository
        .createQueryBuilder('constraint')
        .leftJoinAndSelect('constraint.rolePermission', 'rolePermission')
        .leftJoinAndSelect('rolePermission.role', 'role')
        .leftJoinAndSelect('role.users', 'users')
        .where('constraint.value = :formTypeId', { formTypeId })
        .andWhere('users.id = :userId', { userId })
        .andWhere('constraint.constraint_type = :constraintType', {
          constraintType: ConstraintType.FORM_TYPE,
        })
        .getOne();

      if (!isFormTypeAllowed) {
        throw new ForbiddenException(
          'You do not have access to perform this action',
        );
      }
      const caseFormMapping = await caseFormMappingRepository
        .createQueryBuilder('caseFormMapping')
        .leftJoinAndSelect('caseFormMapping.form', 'form')
        .select([
          'caseFormMapping.id',
          'caseFormMapping.sequence_order',
          'form.id',
          'form.name',
          'form.form_entry_type',
        ])
        .where(
          'caseFormMapping.case_form_type_mapping_id = :caseFormTypeMappingId',
          {
            caseFormTypeMappingId,
          },
        )
        .getMany();

      if (!caseFormMapping.length) {
        throw new NotFoundException(
          'No Forms found for this case and form type',
        );
      }

      return plainToInstance(CaseFormMappingDto, caseFormMapping, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching forms', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch forms for this case and form type',
          );
    }
  }

  async getFormById(
    tenantConnection: DataSource,
    formId: Uuid,
    userId: Uuid,
  ): Promise<FormEntity> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );

      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const userGroup = await userRepository
        .createQueryBuilder('user')
        .leftJoinAndSelect('user.groups', 'group')
        .where('user.id = :userId', { userId })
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
        .leftJoinAndSelect(
          'formFields.permissions',
          'permissions',
          'permissions.group_id IN (:...groupIds)',
          { groupIds: groupIds },
        )
        .leftJoinAndSelect('permissions.group', 'permissionGroup')
        .leftJoinAndSelect(
          'formFields.form_field_dependency',
          'form_field_dependency',
        )
        .leftJoinAndSelect(
          'formFields.form_field_copy_down_to',
          'form_field_copy_down_to',
        )
        .select([
          'form.id',
          'form.name',
          'form.description',
          'form.form_entry_type',
          'pages.id',
          'pages.name',
          'pages.sequence_order',
          'pages.description',
          'formFields.id',
          'formFields.sequence_order',
          'formFields.name',
          'formFields.form_field_type',
          'formFields.sub_form_id',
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
        .where('form.id = :id', { id: formId })
        .orderBy('pages.sequence_order', 'ASC')
        .addOrderBy('formFields.sequence_order', 'ASC')
        .getOne();

      if (!form) throw new NotFoundException('Form does not exist');

      await Promise.all(
        form.pages.map(async (page) => {
          // For each field in page
          await Promise.all(
            page.formFields.map(async (field) => {
              if (!field.form_field_copy_down_to) return;

              // For each copyDown in field
              const values = await Promise.all(
                field.form_field_copy_down_to.map(async (copyDown) => {
                  if (!copyDown.is_active) return null;

                  const value =
                    await this.formSubmissionFetcherService.getFormFieldRawValue(
                      tenantConnection,
                      copyDown.copy_from_field_id,
                    );

                  return { copyDown, value };
                }),
              );

              // Assign values back
              values.forEach((result) => {
                if (result && result.value !== undefined) {
                  result.copyDown.copy_down_value = result.value;
                }
              });
            }),
          );
        }),
      );

      return form;
    } catch (error) {
      logError(`Error retrieving form ${formId}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve form');
    }
  }

  async loadCaseFormForValidation(
    queryRunnerManager: EntityManager,
    caseFormMappingId: Uuid,
  ): Promise<CaseFormMappingEntity> {
    try {
      const caseFormMappingRepository = queryRunnerManager.getRepository(
        CaseFormMappingEntity,
      );

      const caseFormMapping = await caseFormMappingRepository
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
        .where('caseFormMapping.id = :id', { id: caseFormMappingId })
        .select([
          'caseFormMapping.id',
          'form.id',
          'pages.id',
          'formFields.id',
          'formFields.name',
          'formFields.default_value',
          'formFields.validation_rules',
          'field.type',
          'options.id',
          'options.name',
        ])
        .getOne();

      if (!caseFormMapping) {
        throw new NotFoundException(`Form does not exist`);
      }

      return caseFormMapping;
    } catch (error) {
      logError(`Error fetching form`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch form');
    }
  }
}
