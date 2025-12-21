import {
  BadRequestException,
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
  ApproverType,
  RequestAssignmentType,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';
import { CreateApprovalSnapshotLevelDto } from '../../dto/create-approval-snapshot-level.dto';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class ForwardRequestStepHandler {
  private readonly logger = new Logger(ForwardRequestStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleForwardStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    executeRequestStep: ExecuteRequestStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      if (!executeRequestStep.forward_user_id) {
        throw new BadRequestException(
          'Please provide a user to forward the request.',
        );
      }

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

      const approvalLevel: CreateApprovalSnapshotLevelDto = {
        request_id: activeRequestStep.request_id,
        approver_type: ApproverType.MANUAL,
        assigned_user_id: executeRequestStep.forward_user_id,
        approval_workflow_snapshot_id:
          activeRequestStep.approval_workflow_levels_snapshot
            .approval_workflow_snapshot_id,
      };

      const approvalLevelId =
        await this.approvalWorkflowLevelsSnapshotService.insertNewApprovalLevel(
          queryRunnerManager,
          approvalLevel,
          activeRequestStep.approval_workflow_levels_snapshot.sequence_order,
        );

      const nextApprovalLevel: ApprovalLevelSnapshotDto = {
        id: approvalLevelId,
        approval_workflow_snapshot_id:
          activeRequestStep.approval_workflow_levels_snapshot
            .approval_workflow_snapshot_id,
        assigned_user_id: executeRequestStep.forward_user_id,
        approver_type: ApproverType.MANUAL,
      };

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

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        status: RequestStatus.AWAITING_APPROVAL,
      });

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: activeRequestStep.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.APPROVED_AND_FORWARDED,
        cta_type: ApprovalLevelCta.APPROVE_AND_FORWARD,
        performed_by_user_id: userId,
        assigned_to_user_id: nextApprovalLevel.assigned_user_id,
        remark: executeRequestStep.remark,
        status: RequestStatus.AWAITING_APPROVAL,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunnerManager,
        requestStepLog,
      );
      return nextApprovalLevel.id;
    } catch (error) {
      logError('Error executing request step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute request step');
    }
  }
}
