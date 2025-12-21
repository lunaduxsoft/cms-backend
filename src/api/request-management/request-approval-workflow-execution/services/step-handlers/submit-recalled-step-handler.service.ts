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
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { ExecuteRequestStepDto } from '../../dto/execute-request-step.dto';
import { Uuid } from 'src/common/types/common.type';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class SubmitRecalledStepHandler {
  private readonly logger = new Logger(SubmitRecalledStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
  ) {}

  async handleSubmitRecalledStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    executeRequestStep: ExecuteRequestStepDto,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      await this.requestStepStatusService.updateRequestStepStatus(
        queryRunnerManager,
        activeRequestStep.id,
        RequestStepStatus.SUBMITTED,
        executeRequestStep.remark,
      );

      const firstApprovalLevel: ApprovalLevelSnapshotDto =
        await this.approvalWorkflowLevelsSnapshotService.getSpecificApprovalLevel(
          {
            queryRunnerManager,
            requestId: executeRequestStep.request_id,
            sequenceOrder: 1,
          },
        );

      await this.requestStepStatusService.insertRequestStep(
        queryRunnerManager,
        activeRequestStep,
        firstApprovalLevel,
        RequestStepStatus.ACTIVE,
      );

      await this.approvalWorkflowUtilityService.insertRequestAssignment({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        approvalLevel: firstApprovalLevel,
        assignment_type: RequestAssignmentType.APPROVER,
      });

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager,
        requestId: executeRequestStep.request_id,
        status: RequestStatus.AWAITING_APPROVAL,
      });

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: executeRequestStep.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.REQUEST_SUBMITTED,
        cta_type: ApprovalLevelCta.SUBMIT,
        performed_by_user_id: userId,
        assigned_to_user_id: userId,
        remark: executeRequestStep.remark,
        status: RequestStatus.AWAITING_APPROVAL,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunnerManager,
        requestStepLog,
      );

      return firstApprovalLevel.id;
    } catch (error) {
      logError('Error executing request step ', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute request step');
    }
  }
}
