import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { EntityManager } from 'typeorm';
import { ApprovalWorkflowLoaderService } from './approval-workflow-loader.service';
import { ApprovalWorkflowSnapshotEntity } from '../entities/approval-workflow-snapshot.entity';
import { ApprovalWorkflowLevelsSnapshotEntity } from '../entities/approval-workflow-levels-snapshot.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import {
  ApprovalWorkflowLevelsSnapshotDto,
  ApprovalWorkflowSnapshotDto,
} from '../dto/approval-workflow-snapshot.dto';
import { RequestStepStatusEntity } from '../../request-approval-workflow-execution/entities/request-step-status.entity';
import { RequestAssignmentEntity } from '../../request/entities/request-assignment.entity';
import { ApprovalWorkflowEntity } from 'src/api/request-management-workspace/approval-workflow/entities/approval-workflow.entity';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class ApprovalWorkflowManagerService {
  private readonly logger = new Logger(ApprovalWorkflowManagerService.name);

  constructor(
    private readonly approvalWorkflowLoaderService: ApprovalWorkflowLoaderService,
  ) {}

  async createApprovalWorkflowSnapshot(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
    approvalWorkflowId: Uuid,
  ) {
    try {
      const approvalWorkflow: ApprovalWorkflowEntity =
        await this.approvalWorkflowLoaderService.loadApprovalWorkflow(
          queryRunnerManager,
          approvalWorkflowId,
        );

      const approvalWorkflowSnapshotRepository =
        queryRunnerManager.getRepository(ApprovalWorkflowSnapshotEntity);
      const approvalWorkflowLevelsSnapshotRepository =
        queryRunnerManager.getRepository(ApprovalWorkflowLevelsSnapshotEntity);

      const { approval_workflow_levels, ...coreWorkflow } = approvalWorkflow;

      const {
        identifiers: [{ id: approvalWorkflowSnapshotId }],
      } = await approvalWorkflowSnapshotRepository.insert({
        request_id: requestId,
        approval_workflow_id: coreWorkflow.id,
        name: coreWorkflow.name,
        description: coreWorkflow.description,
      });

      // approval workflow levels

      const approvalWorkflowLevels = approval_workflow_levels.map(
        (approvalLevel) => ({
          request_id: requestId,
          approval_workflow_snapshot_id: approvalWorkflowSnapshotId,
          sequence_order: approvalLevel.sequence_order,
          approver_type: approvalLevel.approver_type,
          assigned_user_id: approvalLevel.assigned_user_id,
          submit_to_level_count: approvalLevel.submit_to_level_count,
          note: approvalLevel.note,
          approval_workflow_level_id: approvalLevel.id,
        }),
      );

      await approvalWorkflowLevelsSnapshotRepository.insert(
        approvalWorkflowLevels,
      );
    } catch (error) {
      logError('Error snapshotting Approval Workflow', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to snapshot Approval Workflow',
          );
    }
  }

  async activateInitiaApprovalWorkflowStep(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
  ) {
    try {
      const approvalWorkflowSnapshot: ApprovalWorkflowSnapshotDto =
        await this.approvalWorkflowLoaderService.loadApprovalWorkflowSnapshot(
          queryRunnerManager,
          requestId,
        );

      const approvalWorkflowFirstLevel =
        approvalWorkflowSnapshot.approval_workflow_level_snapshots[0];

      if (!approvalWorkflowFirstLevel) {
        throw new ConflictException(
          'No First Approval Level found in Workflow Snapshot',
        );
      }

      await this.persistInitialStepActivation(
        queryRunnerManager,
        requestId,
        approvalWorkflowFirstLevel,
      );
    } catch (error) {
      logError(
        'Error setting iniital Approval Workflow Step',
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to set initial Approval Workflow Step',
          );
    }
  }

  private async persistInitialStepActivation(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
    approvalWorkflowFirstLevel: ApprovalWorkflowLevelsSnapshotDto,
  ): Promise<void> {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const requestAssignmentRepository = queryRunnerManager.getRepository(
        RequestAssignmentEntity,
      );

      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const requestStepStatusResult = await requestStepStatusRepository.insert({
        request_id: requestId,
        approval_workflow_levels_snapshot_id: approvalWorkflowFirstLevel.id,
        assigned_user_id: approvalWorkflowFirstLevel.assigned_user_id,
        step_status: RequestStepStatus.ACTIVE,
        previous_step_id: null,
      });

      const requestStepId = requestStepStatusResult.identifiers[0].id;

      await Promise.all([
        approvalLevelSnapshotRepository.update(approvalWorkflowFirstLevel.id, {
          latest_request_step_status_id: requestStepId,
        }),

        requestAssignmentRepository.insert({
          request_id: requestId,
          assigned_user_id: approvalWorkflowFirstLevel.assigned_user_id,
        }),
      ]);
    } catch (error) {
      logError('Error activating intial Approval Level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to activate intial  Approval Level',
          );
    }
  }
}
