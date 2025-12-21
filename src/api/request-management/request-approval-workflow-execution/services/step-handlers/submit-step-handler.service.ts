import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { RequestStepStatusService } from '../workflow-handlers/request-step-status.service';
import { ApprovalWorkflowUtilityService } from '../workflow-handlers/approval-workflow-utility.service';
import { ApprovalWorkflowLevelsSnapshotService } from '../workflow-handlers/approval-workflow-levels-snapshot.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import {
  ApprovalLevelCta,
  ApproverType,
  RequestAssignmentType,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';
import { RequestAuditTrailService } from 'src/api/request-management/request-audit-trail/request-audit-trail.service';
import { CreateRequestStepLogDto } from 'src/api/request-management/request-audit-trail/dto/create-request-step-log.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { SubmitRequestDto } from '../../dto/submit-request.dto';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { CreateApprovalSnapshotLevelDto } from '../../dto/create-approval-snapshot-level.dto';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { RequestSubmissionEvent } from 'src/api/request-management/request/events/request-submission.event';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class SubmitStepHandler {
  private readonly logger = new Logger(SubmitStepHandler.name);

  constructor(
    private readonly requestStepStatusService: RequestStepStatusService,
    private readonly approvalWorkflowUtilityService: ApprovalWorkflowUtilityService,
    private readonly approvalWorkflowLevelsSnapshotService: ApprovalWorkflowLevelsSnapshotService,
    private readonly requestAuditTrailService: RequestAuditTrailService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async handleSubmitStep(
    tenantConnection: DataSource,
    submitRequest: SubmitRequestDto,
    user: MinimalObjectDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const firstApprovalLevel: ApprovalLevelSnapshotDto =
        await this.approvalWorkflowLevelsSnapshotService.getSpecificApprovalLevel(
          {
            queryRunnerManager: queryRunner.manager,
            requestId: submitRequest.request_id,
            sequenceOrder: 1,
          },
        );

      const submitterLevelDetails: CreateApprovalSnapshotLevelDto = {
        request_id: submitRequest.request_id,
        approver_type: ApproverType.SUBMITTER,
        assigned_user_id: user.id,
        approval_workflow_snapshot_id:
          firstApprovalLevel.approval_workflow_snapshot_id,
      };

      await this.approvalWorkflowLevelsSnapshotService.insertNewApprovalLevel(
        queryRunner.manager,
        submitterLevelDetails,
      );

      const submitterLevel: ApprovalLevelSnapshotDto =
        await this.approvalWorkflowLevelsSnapshotService.getSpecificApprovalLevel(
          {
            queryRunnerManager: queryRunner.manager,
            requestId: submitRequest.request_id,
            sequenceOrder: 0,
          },
        );

      const requestStepId =
        await this.requestStepStatusService.insertInitialRequestStep(
          queryRunner.manager,
          submitRequest,
          submitterLevel,
          RequestStepStatus.SUBMITTED,
        );

      const currentActiveStep: ActiveRequestStepDto = {
        id: requestStepId,
        request_id: submitRequest.request_id,
        step_status: RequestStepStatus.SUBMITTED,
        approval_workflow_levels_snapshot_id:
          firstApprovalLevel.approval_workflow_snapshot_id,
        assigned_user_id: user.id,
        previous_step_id: null,
        previous_assigned_user_id: null,
      };

      await this.requestStepStatusService.insertRequestStep(
        queryRunner.manager,
        currentActiveStep,
        firstApprovalLevel,
        RequestStepStatus.ACTIVE,
      );

      await this.approvalWorkflowUtilityService.insertRequestAssignment({
        queryRunnerManager: queryRunner.manager,
        requestId: submitRequest.request_id,
        approvalLevel: firstApprovalLevel,
        assignment_type: RequestAssignmentType.APPROVER,
      });

      await this.approvalWorkflowUtilityService.updateRequestStatus({
        queryRunnerManager: queryRunner.manager,
        requestId: submitRequest.request_id,
        status: RequestStatus.AWAITING_APPROVAL,
      });

      const requestStepLog: CreateRequestStepLogDto = {
        request_id: submitRequest.request_id,
        action_category: ActionCategory.REQUEST,
        action_type: ActionType.REQUEST_SUBMITTED,
        cta_type: ApprovalLevelCta.SUBMIT,
        performed_by_user_id: user.id,
        assigned_to_user_id: user.id,
        remark: submitRequest.remark,
        status: RequestStatus.AWAITING_APPROVAL,
      };

      await this.requestAuditTrailService.createRequestStepLog(
        queryRunner.manager,
        requestStepLog,
      );

      await queryRunner.commitTransaction();
    } catch (error) {
      logError('Error executing request step ', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to execute request step');
    } finally {
      await queryRunner.release();
    }

    await this.eventEmitter.emitAsync(
      'request.submitted',
      new RequestSubmissionEvent(tenantConnection, submitRequest.request_id),
    );

    return {
      message: 'Request Submitted',
    };
  }
}
