import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CaseStepStatusService } from '../case-step-status.service';
import { CaseWorkflowUserLevelService } from '../workflow-handlers/case-workflow-user-level.service';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import {
  UserLevelCta,
  UserLevelRole,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';

@Injectable()
export class AssignUserStepHandler {
  private readonly logger = new Logger(AssignUserStepHandler.name);

  constructor(
    private readonly caseStepStatusService: CaseStepStatusService,
    private readonly caseWorkflowUserLevelService: CaseWorkflowUserLevelService,
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async handleAssignUser(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      await this.caseStepStatusService.updateCaseStepStatus(
        queryRunnerManager,
        activeCaseStep.id,
        CaseStepStatus.COMPLETED,
      );

      await this.caseWorkflowUtilityService.updateCaseAssignment(
        queryRunnerManager,
        activeCaseStep.case_id,
        activeCaseStep.case_group_level_id,
        activeCaseStep.case_user_level_id,
      );

      const userLevel: CaseUserLevelDto =
        await this.caseWorkflowUserLevelService.getCurrentUserLevel(
          queryRunnerManager,
          executeCaseStep.case_user_level_id,
        );

      if (userLevel.assigned_role === UserLevelRole.ON_DEMAND) {
        if (!executeCaseStep.assign_to_user_id) {
          throw new BadRequestException(
            'assign_to_user_id is required for ASSIGN_USER CTA.',
          );
        }
        await this.caseWorkflowUserLevelService.assignUserInCaseWorkflowUserLevel(
          queryRunnerManager,
          executeCaseStep.case_user_level_id,
          executeCaseStep.assign_to_user_id,
        );
        userLevel.assigned_user_id = executeCaseStep.assign_to_user_id;
      }

      await this.caseStepStatusService.insertCaseStep(
        queryRunnerManager,
        activeCaseStep,
        userLevel,
        CaseStepStatus.ACTIVE,
      );

      await this.caseWorkflowUtilityService.insertCaseAssignment({
        queryRunnerManager,
        caseId: activeCaseStep.case_id,
        userLevel: userLevel,
      });

      const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
        queryRunnerManager,
        activeCaseStep.case_id,
        executeCaseStep,
        userId,
      );

      const baseLog: CreateCaseStepLogDto = {
        case_id: activeCaseStep.case_id,
        action_category: ActionCategory.WORKFLOW,
        action_type: ActionType.USER_ASSIGNED,
        cta_type: UserLevelCta.ASSIGN_USER,
        performed_by_user_id: userId,
        assigned_to_user_id: executeCaseStep.assign_to_user_id,
        case_remark_id: remarkId,
      };

      await this.caseAuditTrailService.createCaseStepLog(
        queryRunnerManager,
        baseLog,
      );

      return userLevel.id;
    } catch (error) {
      logError('Error executing case step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute case step');
    }
  }
}
