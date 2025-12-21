import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { ExecuteRequestStepDto } from '../../dto/execute-request-step.dto';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { RequestAuditTrailService } from 'src/api/request-management/request-audit-trail/request-audit-trail.service';
import { CreateRequestStepLogDto } from 'src/api/request-management/request-audit-trail/dto/create-request-step-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import {
  ApprovalLevelCta,
  RequestAssignmentType,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class SendBackRequestStepHandler {
  private readonly logger = new Logger(SendBackRequestStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleSendBackStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    executeRequestStep: ExecuteRequestStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      await this.requestStepStatusService.updateRequestStepStatus(
        queryRunnerManager,
        activeRequestStep.id,
        RequestStepStatus.SENT_BACK,
        executeRequestStep.remark,
      );

      await this.approvalWorkflowUtilityService.updateRequestAssignment(
        queryRunnerManager,
        activeRequestStep.request_id,
        activeRequestStep.approval_workflow_levels_snapshot_id,
      );

      const previousApprovalLevel: ApprovalLevelSnapshotDto =
        await this.approvalWorkflowLevelsSnapshotService.getPreviousApprovalLevel(
          queryRunnerManager,
          activeRequestStep,
        );

      await this.requestStepStatusService.insertRequestStep(
        queryRunnerManager,
        activeRequestStep,
        previousApprovalLevel,
        RequestStepStatus.ACTIVE,
      );

      await this.approvalWorkflowUtilityService.insertRequestAssignment({
        queryRunnerManager,
        requestId: activeRequestStep.request_id,
        approvalLevel: previousApprovalLevel,
        assignment_type: RequestAssignmentType.APPROVER,
      });

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        status: RequestStatus.SENT_BACK,
      });

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: activeRequestStep.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.APPROVED_AND_FORWARDED,
        cta_type: ApprovalLevelCta.APPROVE_AND_FORWARD,
        performed_by_user_id: userId,
        assigned_to_user_id: userId,
        remark: executeRequestStep.remark,
        status: RequestStatus.SENT_BACK,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunnerManager,
        requestStepLog,
      );

      return previousApprovalLevel.id;
    } catch (error) {
      logError('Error in executing send back step', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute Send Back Step');
    }
  }
}
