import {
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { EntityManager } from 'typeorm';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { RequestAssignmentEntity } from '../../../request/entities/request-assignment.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { plainToInstance } from 'class-transformer';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { RequestStepStatusEntity } from '../../entities/request-step-status.entity';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import {
  RequestAssignmentType,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';

@Injectable()
export class ApprovalWorkflowUtilityService {
  private readonly logger = new Logger(ApprovalWorkflowUtilityService.name);

  async loadActiveRequestStep(
    queryRunnerManager: EntityManager,
    requestStepId: Uuid,
  ): Promise<ActiveRequestStepDto> {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const activeRequestStep = await requestStepStatusRepository
        .createQueryBuilder('requestStep')
        .leftJoinAndSelect(
          'requestStep.approval_workflow_levels_snapshot',
          'approval_workflow_levels_snapshot',
        )
        .select([
          'requestStep.id',
          'requestStep.request_id',
          'requestStep.approval_workflow_levels_snapshot_id',
          'requestStep.step_status',
          'requestStep.assigned_user_id',
          'requestStep.previous_step_id',
          'requestStep.previous_assigned_user_id',
          'approval_workflow_levels_snapshot.approval_workflow_snapshot_id',
          'approval_workflow_levels_snapshot.sequence_order',
        ])
        .where('requestStep.id = :id', { id: requestStepId })
        .orderBy('approval_workflow_levels_snapshot.sequence_order', 'ASC')
        .getOne();

      if (!activeRequestStep) {
        throw new NotFoundException(`No active approval workflow step found`);
      }
      return plainToInstance(ActiveRequestStepDto, activeRequestStep, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError(`Error fetching active step in case `, this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch active case step',
      );
    }
  }

  async insertRequestAssignment({
    queryRunnerManager,
    requestId,
    approvalLevel,
    assignment_type,
  }: {
    queryRunnerManager: EntityManager;
    requestId: Uuid;
    approvalLevel: ApprovalLevelSnapshotDto;
    assignment_type: RequestAssignmentType;
  }): Promise<void> {
    try {
      const requestAsignmentRepository = queryRunnerManager.getRepository(
        RequestAssignmentEntity,
      );

      await requestAsignmentRepository.insert({
        request_id: requestId,
        request_assignment_type: assignment_type,
        assigned_user_id: approvalLevel.assigned_user_id ?? null,
        approval_workflow_level_snapshot_id: approvalLevel.id,
      });
    } catch (error) {
      logError('Error creating request assignment', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to creating request assignment',
      );
    }
  }

  async updateRequestAssignment(
    queryRunnerManager: EntityManager,
    requestId: Uuid,
    approval_workflow_level_snapshot_id: Uuid,
  ): Promise<void> {
    try {
      const requestAsignmentRepository = queryRunnerManager.getRepository(
        RequestAssignmentEntity,
      );

      await requestAsignmentRepository.update(
        {
          request_id: requestId,
          approval_workflow_level_snapshot_id:
            approval_workflow_level_snapshot_id,
        },
        {
          is_active: false,
        },
      );
    } catch (error) {
      logError('Error updating request assignment', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to updating request assignment',
      );
    }
  }

  async updateRequestStatus({
    queryRunnerManager,
    requestId,
    status,
  }: {
    queryRunnerManager: EntityManager;
    requestId: Uuid;
    status: RequestStatus;
  }): Promise<void> {
    try {
      const requestRepository = queryRunnerManager.getRepository(RequestEntity);

      const result = await requestRepository.update(requestId, {
        status: status,
      });

      if (result.affected === 0) {
        throw new NotFoundException(
          'Request does not exist or could not be updated',
        );
      }
    } catch (error) {
      logError('Error updating request status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to updating request status',
      );
    }
  }
}
