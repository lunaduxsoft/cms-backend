import {
  Injectable,
  Logger,
  HttpException,
  InternalServerErrorException,
} from '@nestjs/common';
import { CreateRequestStepLogDto } from 'src/api/request-management/request-audit-trail/dto/create-request-step-log.dto';
import { RequestAuditTrailService } from 'src/api/request-management/request-audit-trail/request-audit-trail.service';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import {
  RequestStatus,
  ApprovalLevelCta,
  RequestAssignmentType,
} from 'src/constants/enums/request-management/request.enum';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { ExecuteRequestStepDto } from '../../dto/execute-request-step.dto';
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { Uuid } from 'src/common/types/common.type';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class SendBackToSubmitterStepHandler {
  private readonly logger = new Logger(SendBackToSubmitterStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleSendBackToSubmitterStep(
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

      const submitterLevel: ApprovalLevelSnapshotDto =
        await this.approvalWorkflowLevelsSnapshotService.getSpecificApprovalLevel(
          {
            queryRunnerManager,
            requestId: executeRequestStep.request_id,
            sequenceOrder: 0,
          },
        );

      await this.requestStepStatusService.insertRequestStep(
        queryRunnerManager,
        activeRequestStep,
        submitterLevel,
        RequestStepStatus.ACTIVE,
      );

      await this.approvalWorkflowUtilityService.insertRequestAssignment({
        queryRunnerManager,
        requestId: activeRequestStep.request_id,
        approvalLevel: submitterLevel,
        assignment_type: RequestAssignmentType.SUBMITTER,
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

      return submitterLevel.id;
    } catch (error) {
      logError('Error in executing send back step', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute Send Back Step');
    }
  }
}
