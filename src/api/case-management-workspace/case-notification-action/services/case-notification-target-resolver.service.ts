import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseAsigneeType } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';
import { CaseAssignmentEntity } from 'src/api/case-management/case/entities/case-assignment.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseNotificationActionDto } from '../dto/case-notification-action.dto';

@Injectable()
export class CaseNotificationRecepientResolverService {
  private readonly logger = new Logger(
    CaseNotificationRecepientResolverService.name,
  );

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async resolveCaseEmailTargets(
    tenantConnection: DataSource,
    caseId: Uuid,
    action: CaseNotificationActionDto,
  ): Promise<string[]> {
    try {
      const userIds = await this.resolveUserIds(
        tenantConnection,
        caseId,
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
    caseId: Uuid,
    action: CaseNotificationActionDto,
  ): Promise<Uuid[]> {
    try {
      let userIds: Set<Uuid> = new Set();

      if (action.notify_assigned_user) {
        const caseAssignmentRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          CaseAssignmentEntity,
        );

        const caseAssignments = await caseAssignmentRepository.find({
          where: { case_id: caseId, is_active: true },
          select: [
            'case_group_level_id',
            'assignee_type',
            'assigned_user_id',
            'assigned_group_id',
          ],
        });

        if (caseAssignments?.length) {
          const assignedUserIds = caseAssignments
            .filter(
              (a) =>
                a.assignee_type === CaseAsigneeType.USER && a.assigned_user_id,
            )
            .map((a) => a.assigned_user_id!);

          if (assignedUserIds) {
            assignedUserIds.forEach((id) => userIds.add(id));
          }

          const caseGroupLevelIds = caseAssignments
            .filter(
              (a) =>
                a.assignee_type === CaseAsigneeType.GROUP &&
                a.case_group_level_id,
            )
            .map((a) => a.case_group_level_id!);

          let groupUserIds: Uuid[] = [];

          if (caseGroupLevelIds.length) {
            const caseGroupLevelRepository =
              this.repositoryProvider.getRepository(
                tenantConnection,
                CaseWorkflowGroupLevelEntity,
              );

            const groupUsers = await caseGroupLevelRepository
              .createQueryBuilder('caseGroupLevel')
              .leftJoinAndSelect('caseGroupLevel.group', 'group')
              .leftJoinAndSelect(
                'group.users',
                'users',
                'users.is_active = :isActive',
                { isActive: true },
              )
              .select(['group.id', 'users.id'])
              .where('caseGroupLevel.id IN (:...groupLevelIds)', {
                groupLevelIds: caseGroupLevelIds,
              })
              .getMany();

            groupUserIds = groupUsers.flatMap((caseGroupLevel) =>
              caseGroupLevel.group.users.map((u) => u.id),
            );

            groupUserIds.forEach((id) => userIds.add(id));
          }
        }
      }

      if (action.notify_department_head) {
        const caseAssignmentRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          CaseAssignmentEntity,
        );

        const caseResult = await caseAssignmentRepository
          .createQueryBuilder('caseAssignment')
          .leftJoinAndSelect('caseAssignment.assigned_group', 'assigned_group')
          .select(['caseAssignment.case_id', 'assigned_group.group_head_id'])
          .where('caseAssignment.case_id = :id', { id: caseId })
          .getOne();

        const groupHeadId = caseResult?.assigned_group?.group_head_id;

        if (groupHeadId) {
          userIds.add(groupHeadId);
        }
      }

      if (action.user_ids?.length) {
        action.user_ids.forEach((id) => userIds.add(id));
      }

      return Array.from(userIds);
    } catch (error) {
      logError('Error fetching target user ids', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch target user ids');
    }
  }
}
