import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExecuteRequestStepDto } from '../../dto/execute-request-step.dto';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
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
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class ApproveStepHandler {
  private readonly logger = new Logger(ApproveStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleApproveStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    executeRequestStep: ExecuteRequestStepDto,
    userId: Uuid,
  ): Promise<void> {
    try {
      await this.requestStepStatusService.updateRequestStepStatus(
        queryRunnerManager,
        activeRequestStep.id,
        RequestStepStatus.APPROVED,
        executeRequestStep.remark,
      );

      await this.approvalWorkflowUtilityService.updateRequestAssignment(
        queryRunnerManager,
        activeRequestStep.request_id,
        activeRequestStep.approval_workflow_levels_snapshot_id,
      );

      const isLastLevel: boolean =
        await this.approvalWorkflowLevelsSnapshotService.isLastApprovalLevel({
          queryRunnerManager: queryRunnerManager,
          requestId: executeRequestStep.request_id,
          approvalWorkflowSnapshotId:
            activeRequestStep.approval_workflow_levels_snapshot
              .approval_workflow_snapshot_id,
          currentSequenceOrder:
            activeRequestStep.approval_workflow_levels_snapshot.sequence_order,
        });

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        status: isLastLevel
          ? RequestStatus.APPROVED
          : RequestStatus.AWAITING_APPROVAL,
      });

      if (!isLastLevel) {
        const nextApprovalLevel: ApprovalLevelSnapshotDto =
          await this.approvalWorkflowLevelsSnapshotService.getNextApprovalLevel(
            queryRunnerManager,
            activeRequestStep,
          );

        await this.requestStepStatusService.insertRequestStep(
          queryRunnerManager,
          activeRequestStep,
          nextApprovalLevel,
          RequestStepStatus.ACTIVE,
        );

        await this.approvalWorkflowUtilityService.insertRequestAssignment({
          queryRunnerManager,
          requestId: activeRequestStep.request_id,
          approvalLevel: nextApprovalLevel,
          assignment_type: RequestAssignmentType.APPROVER,
        });
      }

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: activeRequestStep.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.REQUEST_APPROVED,
        cta_type: ApprovalLevelCta.APPROVE,
        performed_by_user_id: userId,
        assigned_to_user_id: null,
        remark: executeRequestStep.remark,
        status: RequestStatus.APPROVED,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunnerManager,
        requestStepLog,
      );
    } catch (error) {
      logError('Error executing request step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute request step');
    }
  }
}
