import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { ManageFormFieldPermissionDto } from './dto/manage-form-field-permission.dto';
import { DataSource, EntityManager } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormFieldPermissionEntity } from './entities/form-field-permission.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { FormFieldPermissionListDto } from './dto/common-form-field-permission-list';
import { FieldPermissionType } from 'src/constants/enums/form-fields.enum';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class FormFieldPermissionService {
  private readonly logger = new Logger(FormFieldPermissionService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createPermissions(
    queryRunnerManager: EntityManager,
    formFieldId: Uuid,
  ) {
    try {
      const formFieldPermissionRepository = queryRunnerManager.getRepository(
        FormFieldPermissionEntity,
      );
      const groupRepository = queryRunnerManager.getRepository(GroupEntity);

      const groups = await groupRepository.find({
        select: ['id'],
        where: { is_active: true },
      });

      const permissionEntities = groups.flatMap((group) => {
        return [FieldPermissionType.VIEW, FieldPermissionType.EDIT].map(
          (permission) => ({
            formField: { id: formFieldId },
            group: { id: group.id },
            permission,
          }),
        );
      });

      await formFieldPermissionRepository.insert(permissionEntities);
    } catch (error) {
      throw new InternalServerErrorException(
        'Failed to set form field permission',
      );
    }
  }

  async managePermissions(
    tenantConnection: DataSource,
    managePermissions: ManageFormFieldPermissionDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldPermissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldPermissionEntity,
        );

      await formFieldPermissionRepository.delete({
        formField: { id: managePermissions.form_field_id },
      });

      const permissionEntities = managePermissions.group_permissions.map(
        (groupPermission) => ({
          formField: { id: managePermissions.form_field_id },
          group: { id: groupPermission.group_id },
          permission: groupPermission.permission,
        }),
      );
      const permission =
        await formFieldPermissionRepository.insert(permissionEntities);
      return {
        message: 'Form field permission set successfully',
        permissionId: permission.identifiers[0].id,
      };
    } catch (error) {
      this.logger.error('Error setting form field permission', error);
      throw new InternalServerErrorException(
        'Failed to set form field permission',
      );
    }
  }

  async getPermissionsByFormField(
    tenantConnection: DataSource,
    formFieldId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldPermissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldPermissionEntity,
        );

      const formFieldPermission = await formFieldPermissionRepository
        .createQueryBuilder('formFieldPermission')
        .leftJoin('formFieldPermission.group', 'groups')
        .leftJoin('formFieldPermission.formField', 'formField')
        .where('formField.id = :formFieldId', { formFieldId })
        .select([
          'formFieldPermission.id',
          'formFieldPermission.permission',
          'groups.id',
          'groups.name',
        ])
        .getMany();

      return {
        data: plainToInstance(FormFieldPermissionListDto, formFieldPermission, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }
}
