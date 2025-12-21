import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { CreateCaseStepLogDto } from 'src/api/case-management/case-audit-trail/dto/create-case-step-log.dto';
import { EntityManager } from 'typeorm';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { ExecuteCaseStepDto } from '../../dto/execute-step.dto';
import { CaseStepStatusService } from '../case-step-status.service';
import { CaseWorkflowUserLevelService } from '../workflow-handlers/case-workflow-user-level.service';
import { CaseWorkflowUtilityService } from '../workflow-handlers/case-workflow-utility.service';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { UserLevelCta } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseUserLevelDto } from '../../dto/case-user-level/case-user-level.dto';

@Injectable()
export class ForwardStepHandler {
  private readonly logger = new Logger(ForwardStepHandler.name);

  constructor(
    private readonly caseStepStatusService: CaseStepStatusService,
    private readonly caseWorkflowUserLevelService: CaseWorkflowUserLevelService,
    private readonly caseWorkflowUtilityService: CaseWorkflowUtilityService,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  private toCreateCaseStepLogDto(
    log: Partial<CreateCaseStepLogDto>,
  ): CreateCaseStepLogDto {
    return log as CreateCaseStepLogDto;
  }

  async handleForwardStep(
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

      const nextUserLevel: CaseUserLevelDto =
        await this.caseWorkflowUserLevelService.getNextUserLevelInGroup(
          queryRunnerManager,
          activeCaseStep,
          executeCaseStep,
        );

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

      const remarkId = await this.caseWorkflowUtilityService.createCaseRemark(
        queryRunnerManager,
        activeCaseStep.case_id,
        executeCaseStep,
        userId,
      );

      const caseStatusId =
        executeCaseStep.case_status_id ??
        nextUserLevel.case_user_update_case_config.case_status_id ??
        null;

      const caseSubStatusId =
        executeCaseStep.case_sub_status_id ??
        nextUserLevel.case_user_update_case_config.case_sub_status_id ??
        null;

      await this.caseWorkflowUtilityService.updateCase({
        queryRunnerManager,
        caseId: activeCaseStep.case_id,
        case_status_id: caseStatusId,
        case_sub_status_id: caseSubStatusId,
      });

      const baseLog = {
        case_id: activeCaseStep.case_id,
        performed_by_user_id: userId,
        case_remark_id: remarkId,
      };

      if (executeCaseStep.case_status_id) {
        this.toCreateCaseStepLogDto({
          ...baseLog,
          case_status_id: executeCaseStep.case_status_id,
        });
      }

      switch (executeCaseStep.cta_type) {
        case UserLevelCta.APPROVE_AND_FORWARD:
          await this.caseAuditTrailService.createCaseStepLog(
            queryRunnerManager,
            this.toCreateCaseStepLogDto({
              ...baseLog,
              action_category: ActionCategory.WORKFLOW,
              action_type: ActionType.APPROVED_AND_FORWARDED,
              cta_type: UserLevelCta.APPROVE_AND_FORWARD,
            }),
          );
          break;

        case UserLevelCta.SEND_FOR_APPROVAL:
        default:
          await this.caseAuditTrailService.createCaseStepLog(
            queryRunnerManager,
            this.toCreateCaseStepLogDto({
              ...baseLog,
              action_category: ActionCategory.WORKFLOW,
              action_type: ActionType.SENT_FOR_APPROVAL,
              cta_type: UserLevelCta.SEND_FOR_APPROVAL,
            }),
          );
          break;
      }

      return nextUserLevel.id;
    } catch (error) {
      logError('Error executing case step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute case step');
    }
  }
}
