import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { EntityManager } from 'typeorm/entity-manager/EntityManager';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseStepStatusService } from '../case-step-status.service';
import { CaseWorkflowUserLevelService } from '../workflow-handlers/case-workflow-user-level.service';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class PushToNextDepartmentStepHandler {
  private readonly logger = new Logger(PushToNextDepartmentStepHandler.name);

  constructor(
    private readonly caseStepStatusService: CaseStepStatusService,
    private readonly caseWorkflowUserLevelService: CaseWorkflowUserLevelService,
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async handlePushToNextDepartment(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    executeCaseStep: ExecuteCaseStepDto,
    userId: Uuid,
  ): Promise<Uuid[]> {
    try {
      await this.caseWorkflowUtilityService.validateDocumentUpload(
        queryRunnerManager,
        activeCaseStep.case_group_level_id,
      );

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

      const nextUserLevels: CaseUserLevelDto[] =
        await this.caseWorkflowUserLevelService.getUserInNextGroup(
          queryRunnerManager,
          activeCaseStep,
          executeCaseStep,
        );
      const userLevelIds: Uuid[] = [];

      for (const nextUserLevel of nextUserLevels) {
        if (!nextUserLevel.assigned_user_id) {
          throw new BadRequestException(
            'User not assigned for next user level',
          );
        }
        await this.caseStepStatusService.insertCaseStep(
          queryRunnerManager,
          activeCaseStep,
          nextUserLevel,
          CaseStepStatus.ACTIVE,
        );

        await this.caseWorkflowUtilityService.insertCaseAssignment({
          queryRunnerManager,
          caseId: activeCaseStep.case_id,
          userLevel: nextUserLevel,
        });

        userLevelIds.push(nextUserLevel.id);
      }

      const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
        queryRunnerManager,
        activeCaseStep.case_id,
        executeCaseStep,
        userId,
      );

      const caseStatusId = executeCaseStep.case_status_id ?? null;

      const caseSubStatusId = executeCaseStep.case_sub_status_id ?? null;

      await this.caseWorkflowUtilityService.updateCase({
        queryRunnerManager,
        caseId: activeCaseStep.case_id,
        case_status_id: caseStatusId,
        case_sub_status_id: caseSubStatusId,
      });

      const forwardLog: CreateCaseStepLogDto = {
        case_id: activeCaseStep.case_id,
        action_category: ActionCategory.WORKFLOW,
        action_type: ActionType.APPROVED_AND_PUSHED_TO_NEXT_DEPARTMENT,
        cta_type: UserLevelCta.APPROVE_AND_PUSH_TO_NEXT_DEPARTMENT,
        performed_by_user_id: userId,
        case_remark_id: remarkId,
      };

      if (executeCaseStep.case_status_id) {
        forwardLog.case_status_id = executeCaseStep.case_status_id;
      }

      await this.caseAuditTrailService.createCaseStepLog(
        queryRunnerManager,
        forwardLog,
      );

      return userLevelIds;
    } catch (error) {
      logError('Error executing next group level step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to execute next group level step',
          );
    }
  }
}
