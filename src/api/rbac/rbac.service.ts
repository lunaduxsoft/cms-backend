import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RolePermissionEntity } from '../teams/permission/entities/role-permission.entity';
import { ConstraintType } from 'src/constants/enums/permission.enums';
import { RolePermissionConstraintEntity } from '../teams/permission/entities/role-permission-constraint.entity';

@Injectable()
export class RbacService {
  private readonly logger = new Logger(RbacService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async userHasPermissions(
    tenantConnection: DataSource,
    userId: Uuid,
    requiredPermissions: string[],
    constraintContext?: any,
  ) {
    try {
      const userPermissions = await this.getUserPermissions(
        tenantConnection,
        userId,
      );

      for (const permissionKey of requiredPermissions) {
        const hasPermission = userPermissions.find(
          (permission) => permission.key === permissionKey,
        );
        if (!hasPermission) {
          // this.logger.warn(
          //   `User ${userId} missing permission: ${permissionKey}`,
          // );
          return false;
        }

        if (hasPermission.is_dynamic) {
          const constraintsOk = this.checkConstraints(
            hasPermission.constraints,
            constraintContext,
          );

          if (!constraintsOk) {
            this.logger.warn(
              `User ${userId} failed constraints check for permission: ${permissionKey}`,
            );
            return false;
          }
        }
      }
      return true;
    } catch (error) {
      logError('Error checking user permissions', this.logger, error);
      return false; // fail safe deny
    }
  }

  async getUserPermissions(tenantConnection: DataSource, userId: Uuid) {
    const rolePermissionRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      RolePermissionEntity,
    );

    const permissions = await rolePermissionRepository
      .createQueryBuilder('rolePermissions')
      .innerJoin('rolePermissions.role', 'role')
      .innerJoinAndSelect('rolePermissions.permission', 'permission')
      .innerJoin('role.users', 'user')
      .leftJoinAndSelect(
        'rolePermissions.rolePermissionConstraints',
        'rolePermissionConstraints',
      )
      .select([
        'rolePermissions.id',
        'permission.key',
        'permission.is_dynamic',
        'rolePermissionConstraints.constraint_type',
        'rolePermissionConstraints.value',
      ])
      .where('user.id = :userId', { userId })
      .getMany();

    return permissions.map((rp) => ({
      key: rp.permission.key,
      is_dynamic: rp.permission.is_dynamic,
      constraints: rp.rolePermissionConstraints.map((c) => ({
        constraint_type: c.constraint_type,
        values: [c.value],
      })),
    }));
  }

  private checkConstraints(constraints: any[], context: any): boolean {
    if (!constraints?.length) return true;

    for (const constraint of constraints) {
      if (constraint.constraint_type === 'FORM_TYPE') {
        if (!context?.formTypeId) {
          return false;
        }
        if (!constraint.values.includes(context.formTypeId)) {
          return false;
        }
      }
    }

    return true;
  }

  async getAllowedIds(
    tenantConnection: DataSource,
    userId: string,
    requiredPermission: string,
    constraintType?: ConstraintType,
  ): Promise<string[]> {
    try {
      const constraintRepo = this.repositoryProvider.getRepository(
        tenantConnection,
        RolePermissionConstraintEntity,
      );

      const constraints = await constraintRepo
        .createQueryBuilder('constraint')
        .leftJoinAndSelect('constraint.rolePermission', 'rolePermission')
        .leftJoinAndSelect('rolePermission.permission', 'permission')
        .leftJoinAndSelect('rolePermission.role', 'role')
        .leftJoinAndSelect('role.users', 'users')
        .select('constraint.value', 'value')
        .where('users.id = :userId', { userId })
        .andWhere('permission.key = :permission', {
          permission: requiredPermission,
        })
        .andWhere('constraint.constraint_type = :constraintType', {
          constraintType,
        })
        .getRawMany();

      return constraints.map((c) => c.value);
    } catch (error) {
      logError('Error fetching allowed constriants', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch allowed constriants',
      );
    }
  }
}
