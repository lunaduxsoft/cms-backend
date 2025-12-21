import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { ApprovalWorkflowSnapshotEntity } from 'src/api/request-management/request-approval-workflow-manager/entities/approval-workflow-snapshot.entity';
import { Uuid } from 'src/common/types/common.type';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { RequestStepStatusEntity } from '../../entities/request-step-status.entity';

@Injectable()
export class ApprovalWorkflowProgressLoaderService {
  private readonly logger = new Logger(
    ApprovalWorkflowProgressLoaderService.name,
  );

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async fetchApprovalWorkflowProgress(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<ApprovalWorkflowSnapshotEntity> {
    try {
      const approvalWorkflowSnapshotRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          ApprovalWorkflowSnapshotEntity,
        );
      const approvalWorkflow = await approvalWorkflowSnapshotRepository
        .createQueryBuilder('approvalWorkflowSnapshot')
        .leftJoinAndSelect(
          'approvalWorkflowSnapshot.approval_workflow_level_snapshots',
          'approval_workflow_level_snapshots',
        )
        .leftJoinAndSelect(
          'approval_workflow_level_snapshots.assigned_user',
          'assigned_user',
        )
        .leftJoinAndSelect(
          'approval_workflow_level_snapshots.request_step_status',
          'request_step_status',
        )
        .select([
          'approvalWorkflowSnapshot.id',
          'approval_workflow_level_snapshots.id',
          'approval_workflow_level_snapshots.sequence_order',
          'approval_workflow_level_snapshots.assigned_user_id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'request_step_status.id',
          'request_step_status.step_status',
          'request_step_status.remark',
          'request_step_status.started_at',
          'request_step_status.completed_at',
        ])
        .where('approvalWorkflowSnapshot.request_id = :requestId', {
          requestId,
        })
        .orderBy('approval_workflow_level_snapshots.sequence_order', 'ASC')
        .getOne();

      if (!approvalWorkflow) {
        throw new NotFoundException('No approval workflow for this request');
      }

      return approvalWorkflow;
    } catch (error) {
      logError(`Error fetching approval workflow progress`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch approval workflow progress.',
          );
    }
  }

  async fetchActiveApprovalLevel(
    tenantConnection: DataSource,
    requestId: string,
  ): Promise<ApprovalWorkflowSnapshotEntity> {
    try {
      const approvalWorkflowSnapshotRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          ApprovalWorkflowSnapshotEntity,
        );

      const activeApprovalLevel = await approvalWorkflowSnapshotRepository
        .createQueryBuilder('approvalWorkflowSnapshot')
        .leftJoinAndSelect(
          'approvalWorkflowSnapshot.approval_workflow_level_snapshots',
          'approval_workflow_level_snapshots',
        )
        .leftJoinAndSelect(
          'approval_workflow_level_snapshots.request_step_status',
          'request_step_status',
        )
        .leftJoinAndSelect(
          'approval_workflow_level_snapshots.assigned_user',
          'assigned_user',
        )
        .select([
          'approvalWorkflowSnapshot.id',
          'approvalWorkflowSnapshot.request_id',
          'approval_workflow_level_snapshots.id',
          'approval_workflow_level_snapshots.assigned_user_id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'request_step_status.id',
          'request_step_status.step_status',
          'request_step_status.started_at',
          'request_step_status.completed_at',
        ])
        .where('approvalWorkflowSnapshot.request_id = :requestId', {
          requestId,
        })
        .andWhere('request_step_status.step_status = :status', {
          status: CaseStepStatus.ACTIVE,
        })
        .getOne();

      if (!activeApprovalLevel) {
        throw new NotFoundException(
          'No active approval workflow level found for this request',
        );
      }

      // this.logger.debug(
      //   'activeApprovalLevel :',
      //   JSON.stringify(activeApprovalLevel, null, 2),
      // );

      return activeApprovalLevel;
    } catch (error) {
      logError(`Error fetching active approval levels`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch active approval levels.',
          );
    }
  }

  async fetchRequestStepStatus(
    tenantConnection: DataSource,
    requestId: string,
  ): Promise<RequestStepStatusEntity[]> {
    try {
      const requestStepStatusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestStepStatusEntity,
      );

      const requestSteps = await requestStepStatusRepository
        .createQueryBuilder('requestStepStatus')
        .leftJoinAndSelect('requestStepStatus.assigned_user', 'assigned_user')
        .select([
          'requestStepStatus.step_status',
          'requestStepStatus.started_at',
          'requestStepStatus.completed_at',
          'requestStepStatus.step_status',
          'requestStepStatus.remark',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
        ])
        .where('requestStepStatus.request_id = :requestId', {
          requestId,
        })
        .getMany();

      if (!requestSteps) {
        throw new NotFoundException(
          'No active approval workflow level found for this request',
        );
      }

      return requestSteps;
    } catch (error) {
      logError(`Error fetching request steps`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch request steps.');
    }
  }
}
