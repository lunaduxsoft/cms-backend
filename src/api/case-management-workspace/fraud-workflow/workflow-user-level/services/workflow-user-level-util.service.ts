import {
  InternalServerErrorException,
  NotFoundException,
  HttpException,
  Injectable,
  BadRequestException,
  Logger,
} from '@nestjs/common';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { CreateUserLevelsDto } from '../dto/create-workflow-user-level.dto';
import {
  UserLevelCta,
  UserLevelRole,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';

@Injectable()
export class WorkflowUserLevelUtil {
  private readonly logger = new Logger(WorkflowUserLevelUtil.name);

  async validateOnDemandLevel(
    currentUserLevel: CreateUserLevelsDto,
    previousUserLevel: CreateUserLevelsDto,
  ) {
    if (
      currentUserLevel.user_role === UserLevelRole.ON_DEMAND &&
      currentUserLevel.sequence_order !== 1
    ) {
      const hasAssignUserCta = previousUserLevel?.set_cta_config?.some(
        (cta) => cta.key === UserLevelCta.ASSIGN_USER,
      );

      if (!hasAssignUserCta) {
        throw new BadRequestException(
          `ON_DEMAND user at sequence ${currentUserLevel.sequence_order} requires ASSIGN_USER CTA in the previous level.`,
        );
      }
    }
  }

  async resolveUserByRole(
    queryRunnerManager: EntityManager,
    userLevelRole: UserLevelRole,
    workflowGroupId: Uuid,
    previousUserId?: Uuid | null,
  ): Promise<Uuid> {
    try {
      if (userLevelRole === UserLevelRole.DEPARTMENT_HEAD) {
        const workflowGroupRepository = queryRunnerManager.getRepository(
          WorkflowGroupLevelEntity,
        );
        const departmentHead = await workflowGroupRepository
          .createQueryBuilder('workflowGroupLevel')
          .leftJoinAndSelect('workflowGroupLevel.group', 'group')
          .select(['workflowGroupLevel.id', 'group.group_head_id'])
          .where('workflowGroupLevel.id = :id', { id: workflowGroupId })
          .getOne();

        if (!departmentHead) {
          throw new NotFoundException(`No HOD found for group`);
        }
        return departmentHead.group.group_head_id;
      } else if (userLevelRole === UserLevelRole.REPORTING_MANAGER) {
        const userRepository = queryRunnerManager.getRepository(UserEntity);
        const reportingManager = await userRepository
          .createQueryBuilder('user')
          .select(['user.id', 'user.reporting_manager_id', 'user.is_active'])
          .where('id = :id', { id: previousUserId })
          .andWhere('user.is_active = true')
          .getOne();

        if (!reportingManager) {
          throw new NotFoundException(
            `No Reporting Manager found for user ${previousUserId}`,
          );
        }
        return reportingManager.reporting_manager_id;
      }
    } catch (error) {
      logError('Error fetching user by role', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch user by role');
    }
  }
}
