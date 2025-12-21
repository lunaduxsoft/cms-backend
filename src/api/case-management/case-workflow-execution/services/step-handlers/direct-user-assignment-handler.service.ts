import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CaseWorkflowUserLevelService } from '../workflow-handlers/case-workflow-user-level.service';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import { DirectAssignUserDto } from '../../dto/direct-assign-user.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@Injectable()
export class DirectUserAssignmentStepHandler {
  private readonly logger = new Logger(DirectUserAssignmentStepHandler.name);

  constructor(
    private readonly caseWorkflowUserLevelService: CaseWorkflowUserLevelService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async directAssignUser(
    tenantConnection: DataSource,
    directUserAssignment: DirectAssignUserDto,
    user: MinimalUserDto,
  ): Promise<Uuid> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const userLevel: CaseUserLevelDto =
        await this.caseWorkflowUserLevelService.getCurrentUserLevel(
          queryRunner.manager,
          directUserAssignment.case_user_level_id,
        );

      await this.caseWorkflowUserLevelService.assignUserInCaseWorkflowUserLevel(
        queryRunner.manager,
        directUserAssignment.case_user_level_id,
        directUserAssignment.assign_to_user_id,
      );
      userLevel.assigned_user_id = directUserAssignment.assign_to_user_id;

      const baseLog: CreateCaseStepLogDto = {
        case_id: directUserAssignment.case_id,
        action_category: ActionCategory.WORKFLOW,
        action_type: ActionType.USER_ASSIGNED,
        cta_type: UserLevelCta.ASSIGN_USER,
        performed_by_user_id: user.id,
        assigned_to_user_id: directUserAssignment.assign_to_user_id,
      };

      await this.caseAuditTrailService.createCaseStepLog(
        queryRunner.manager,
        baseLog,
      );

      await queryRunner.commitTransaction();
      return userLevel.id;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error assigning user', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to assign user');
    } finally {
      await queryRunner.release();
    }
  }
}
