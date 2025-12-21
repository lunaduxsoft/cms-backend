import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { ApprovalWorkflowSnapshotEntity } from '../entities/approval-workflow-snapshot.entity';
import { ApprovalWorkflowSnapshotDto } from '../dto/approval-workflow-snapshot.dto';
import { ApprovalWorkflowEntity } from 'src/api/request-management-workspace/approval-workflow/entities/approval-workflow.entity';

@Injectable()
export class ApprovalWorkflowLoaderService {
  private readonly logger = new Logger(ApprovalWorkflowLoaderService.name);

  async loadApprovalWorkflow(
    queryRunnerManager: EntityManager,
    approvalWorkflowId: Uuid,
  ): Promise<ApprovalWorkflowEntity> {
    try {
      const approvalWorkflowRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowEntity,
      );

      const workflow = await approvalWorkflowRepository
        .createQueryBuilder('approvalWorkflow')
        .leftJoinAndSelect(
          'approvalWorkflow.approval_workflow_levels',
          'approval_workflow_levels',
        )
        .where('approvalWorkflow.id = :id', { id: approvalWorkflowId })
        .select([
          'approvalWorkflow.id',
          'approvalWorkflow.name',
          'approvalWorkflow.description',
          'approvalWorkflow.sequence_order',
          'approval_workflow_levels.id',
          'approval_workflow_levels.sequence_order',
          'approval_workflow_levels.approver_type',
          'approval_workflow_levels.assigned_user_id',
          'approval_workflow_levels.submit_to_level_count',
          'approval_workflow_levels.note',
        ])
        .orderBy('approval_workflow_levels.sequence_order', 'ASC')
        .getOne();

      if (!workflow) {
        throw new NotFoundException(`Approval Workflow does not exist`);
      }
      return plainToInstance(ApprovalWorkflowEntity, workflow);
    } catch (error) {
      logError(`Error fetching  Approval Workflow`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch Approval Workflow');
    }
  }

  async loadApprovalWorkflowSnapshot(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
  ): Promise<ApprovalWorkflowSnapshotDto> {
    try {
      const approvalWorkflowSnapshotRepository =
        queryRunnerManager.getRepository(ApprovalWorkflowSnapshotEntity);

      const workflowSnapshot = await approvalWorkflowSnapshotRepository
        .createQueryBuilder('approvalWorkflowSnapshot')
        .leftJoinAndSelect(
          'approvalWorkflowSnapshot.approval_workflow_level_snapshots',
          'approval_workflow_level_snapshots',
        )
        .select([
          'approvalWorkflowSnapshot.id',
          'approval_workflow_level_snapshots.id',
          'approval_workflow_level_snapshots.sequence_order',
          'approval_workflow_level_snapshots.approver_type',
          'approval_workflow_level_snapshots.assigned_user_id',
          'approval_workflow_level_snapshots.submit_to_level_count',
          'approval_workflow_level_snapshots.note',
        ])
        .where('approvalWorkflowSnapshot.request_id = :id', {
          id: requestId,
        })
        .andWhere(
          'approval_workflow_level_snapshots.sequence_order = :sequence',
          { sequence: 1 },
        )
        .orderBy('approval_workflow_level_snapshots.sequence_order', 'ASC')
        .getOne();

      if (!workflowSnapshot) {
        throw new NotFoundException(
          `Approval Workflow Snapshot does not exist`,
        );
      }
      return plainToInstance(ApprovalWorkflowSnapshotDto, workflowSnapshot);
    } catch (error) {
      logError(
        `Error fetching  Approval Workflow Snapshot`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch Approval Workflow Snapshot',
          );
    }
  }
}
