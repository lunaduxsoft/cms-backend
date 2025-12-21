import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { ExecuteRequestStepDto } from '../../dto/execute-request-step.dto';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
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
import { Uuid } from 'src/common/types/common.type';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class RecallStepHandler {
  private readonly logger = new Logger(RecallStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleRecallStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    executeRequestStep: ExecuteRequestStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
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

      await this.requestStepStatusService.insertInitialRequestStep(
        queryRunnerManager,
        executeRequestStep,
        submitterLevel,
        RequestStepStatus.ACTIVE,
      );

      await this.approvalWorkflowUtilityService.insertRequestAssignment({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        approvalLevel: submitterLevel,
        assignment_type: RequestAssignmentType.SUBMITTER,
      });

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        status: RequestStatus.RECALLED,
      });

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: activeRequestStep.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.RECALLED,
        cta_type: ApprovalLevelCta.RECALL,
        performed_by_user_id: userId,
        assigned_to_user_id: userId,
        remark: executeRequestStep.remark,
        status: RequestStatus.RECALLED,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunnerManager,
        requestStepLog,
      );

      await this.requestStepStatusService.deleteRequestStepStatus(
        queryRunnerManager,
        activeRequestStep.id,
      );

      return submitterLevel.id;
    } catch (error) {
      logError('Error executing request step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute request step');
    }
  }
}
