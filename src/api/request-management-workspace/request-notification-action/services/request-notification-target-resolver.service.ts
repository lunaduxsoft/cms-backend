import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { RequestNotificationActionDto } from '../dto/request-notification-action.dto';
import { RequestAssignmentEntity } from '../../../request-management/request/entities/request-assignment.entity';

@Injectable()
export class RequestNotificationRecepientResolverService {
  private readonly logger = new Logger(
    RequestNotificationRecepientResolverService.name,
  );

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async resolveEmailTargets(
    tenantConnection: DataSource,
    requestId: Uuid,
    action: RequestNotificationActionDto,
  ): Promise<string[]> {
    try {
      const userIds = await this.resolveUserIds(
        tenantConnection,
        requestId,
        action,
      );

      const userEmails: string[] = [];

      if (userIds.length > 0) {
        const userRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          UserEntity,
        );

        const users = await userRepository
          .createQueryBuilder('user')
          .select(['user.email_id'])
          .where('user.id IN (:...userIds)', { userIds })
          .andWhere('user.email_id IS NOT NULL')
          .getMany();

        userEmails.push(...users.map((user) => user.email_id).filter(Boolean));
      }

      const customEmails = action.custom_email ?? [];

      const deduplicatedEmails = Array.from(
        new Set([...userEmails, ...customEmails]),
      );

      return deduplicatedEmails;
    } catch (error) {
      logError('Error fetching target user emails', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch target user emails',
      );
    }
  }

  async resolveUserIds(
    tenantConnection: DataSource,
    requestId: Uuid,
    action: RequestNotificationActionDto,
  ): Promise<Uuid[]> {
    try {
      const userIds = new Set<Uuid>();

      if (action.notify_assigned_user) {
        const requestAssignmentRepository =
          this.repositoryProvider.getRepository(
            tenantConnection,
            RequestAssignmentEntity,
          );

        const requestAssignments = await requestAssignmentRepository.find({
          where: { request_id: requestId, is_active: true },
          select: ['assigned_user_id', 'approval_workflow_level_snapshot_id'],
        });

        if (requestAssignments?.length) {
          for (const { assigned_user_id } of requestAssignments) {
            if (assigned_user_id) userIds.add(assigned_user_id);
          }
        }
      }

      if (action.user_ids?.length) {
        for (const id of action.user_ids) {
          if (id) userIds.add(id);
        }
      }

      return Array.from(userIds);
    } catch (error) {
      logError('Error fetching target user ids', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch target user ids');
    }
  }
}
