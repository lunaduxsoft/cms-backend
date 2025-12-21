import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { RbacService } from 'src/api/rbac/rbac.service';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  PermissionKey,
  ConstraintType,
} from 'src/constants/enums/permission.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';

@Injectable()
export class CaseUtilsService {
  private readonly logger = new Logger(CaseUtilsService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly rbacService: RbacService,
  ) {}

  async getAllowedGroupIds(
    tenantConnection: DataSource,
    userId: Uuid,
    ownPermission: PermissionKey,
    otherGroupPermission: PermissionKey,
  ): Promise<string[]> {
    try {
      let allowedGroupIds: string[] = [];
      const canManageOwn = await this.rbacService.userHasPermissions(
        tenantConnection,
        userId,
        [ownPermission],
      );

      const canManageOthers = await this.rbacService.userHasPermissions(
        tenantConnection,
        userId,
        [otherGroupPermission],
      );

      if (canManageOwn) {
        const userRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          UserEntity,
        );

        const userWithGroups = await userRepository
          .createQueryBuilder('user')
          .leftJoinAndSelect('user.groups', 'groups')
          .where('user.id = :userId', { userId })
          .getOne();

        if (userWithGroups?.groups?.length) {
          allowedGroupIds.push(...userWithGroups.groups.map((g) => g.id));
        }
      }

      if (canManageOthers) {
        const otherGroupIds = await this.rbacService.getAllowedIds(
          tenantConnection,
          userId,
          otherGroupPermission,
          ConstraintType.GROUP,
        );
        allowedGroupIds.push(...otherGroupIds);
      }

      return [...new Set(allowedGroupIds)];
    } catch (error) {
      logError('Error fetching allowed constriants', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch allowed constriants',
          );
    }
  }
}
