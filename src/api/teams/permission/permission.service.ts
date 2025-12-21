import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource, EntityManager } from 'typeorm';
import { AssignPermissionsDto } from './dto/assign-permissions.dto';
import { RolePermissionConstraintEntity } from './entities/role-permission-constraint.entity';
import { RolePermissionEntity } from './entities/role-permission.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { PermissionEntity } from './entities/permission.entity';
import {
  ParentPermissionGroupDto,
  PermissionListDto,
} from './dto/permission-list.dto';

@Injectable()
export class PermissionService {
  private readonly logger = new Logger(PermissionService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async assignPermissionsToRole(
    queryRunnerManager: EntityManager,
    roleId: Uuid,
    permissions: AssignPermissionsDto[],
  ) {
    try {
      const rolePermissionRepository =
        queryRunnerManager.getRepository(RolePermissionEntity);
      const constraintRepository = queryRunnerManager.getRepository(
        RolePermissionConstraintEntity,
      );

      for (const perm of permissions) {
        const rolePermissionResult = await rolePermissionRepository.insert({
          role_id: roleId,
          permission_id: perm.permission_id,
        });

        const rolePermissionId = rolePermissionResult.identifiers[0].id;

        if (perm.constraints) {
          const constraintsToInsert = [];

          for (const value of perm.constraints.values) {
            constraintsToInsert.push({
              role_permission_id: rolePermissionId,
              constraint_type: perm.constraints.constraint_type,
              value: value,
            });
          }

          if (constraintsToInsert.length) {
            await constraintRepository.insert(constraintsToInsert);
          }
        }
      }
    } catch (error) {
      logError('Error setting Permissions', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to Assign Permissions to Role',
      );
    }
  }

  async getPermissions(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const permissionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PermissionEntity,
      );

      const permissions = await permissionRepository
        .createQueryBuilder('permissions')
        .getMany();

      const grouped: Record<string, Record<string, PermissionListDto[]>> = {};

      for (const perm of permissions) {
        if (!grouped[perm.parent]) {
          grouped[perm.parent] = {};
        }
        if (!grouped[perm.parent][perm.child]) {
          grouped[perm.parent][perm.child] = [];
        }

        grouped[perm.parent][perm.child].push({
          id: perm.id,
          type: perm.type,
          name: perm.name,
          description: perm.description,
          key: perm.key,
          is_dynamic: perm.is_dynamic,
        });
      }

      const response: ParentPermissionGroupDto[] = Object.entries(grouped).map(
        ([parent, children]) => ({
          parent,
          children: Object.entries(children).map(([child, perms]) => ({
            child,
            permissions: perms,
          })),
        }),
      );

      return {
        data: response,
      };
    } catch (error) {
      logError('Error fetching permissions', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch permissions');
    }
  }
}
