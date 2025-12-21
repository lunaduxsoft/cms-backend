import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { RequestStepStatusEntity } from '../../entities/request-step-status.entity';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { ApprovalWorkflowLevelsSnapshotEntity } from '../../../request-approval-workflow-manager/entities/approval-workflow-levels-snapshot.entity';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { SubmitRequestDto } from '../../dto/submit-request.dto';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Injectable()
export class RequestStepStatusService {
  private readonly logger = new Logger(RequestStepStatusService.name);

  // async insertRequestSubmitterStep(
  //   queryRunnerManager: EntityManager,
  //   submmiterUserId: Uuid,
  //   submitRequest: SubmitRequestDto,
  //   stepStatus: CaseStepStatus,
  // ): Promise<Uuid> {
  //   try {
  //     const requestStepStatusRepository = queryRunnerManager.getRepository(
  //       RequestStepStatusEntity,
  //     );

  //     const requestStepResult = await requestStepStatusRepository.insert({
  //       request_id: submitRequest.request_id,
  //       assigned_user_id: submmiterUserId,
  //       step_status: stepStatus,
  //       remark: submitRequest.remark,
  //     });

  //     return requestStepResult.identifiers[0].id;
  //   } catch (error) {
  //     logError(
  //       'Error inserting Submitter Request Step Status',
  //       this.logger,
  //       error,
  //     );
  //     throw new InternalServerErrorException(
  //       'Failed to insert submitter request step status',
  //     );
  //   }
  // }

  async insertInitialRequestStep(
    queryRunnerManager: EntityManager,
    submitRequest: SubmitRequestDto,
    initialApprovalLevel: ApprovalLevelSnapshotDto,
    stepStatus: RequestStepStatus,
  ): Promise<Uuid> {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const requestStepStatusResult = await requestStepStatusRepository.insert({
        request_id: submitRequest.request_id,
        approval_workflow_levels_snapshot_id: initialApprovalLevel.id,
        assigned_user_id: initialApprovalLevel.assigned_user_id ?? null,
        step_status: stepStatus,
        remark: submitRequest.remark,
      });

      const requestStepId = requestStepStatusResult.identifiers[0].id;

      await approvalLevelSnapshotRepository.update(initialApprovalLevel.id, {
        latest_request_step_status_id: requestStepId,
      });

      return requestStepId;
    } catch (error) {
      logError(
        'Error inserting Initial Request Step Status',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to insert initial request step status',
      );
    }
  }

  async insertRequestStep(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
    approvalLevel: ApprovalLevelSnapshotDto,
    stepStatus: RequestStepStatus,
  ) {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const requestStepStatusResult = await requestStepStatusRepository.insert({
        request_id: activeRequestStep.request_id,
        approval_workflow_levels_snapshot_id: approvalLevel.id,
        assigned_user_id: approvalLevel.assigned_user_id ?? null,
        previous_step_id: activeRequestStep.id,
        previous_assigned_user_id: activeRequestStep.assigned_user_id,
        step_status: stepStatus,
      });

      const requestStepId = requestStepStatusResult.identifiers[0].id;

      await approvalLevelSnapshotRepository.update(approvalLevel.id, {
        latest_request_step_status_id: requestStepId,
      });
    } catch (error) {
      logError('Error inserting Request Step Status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to insert request step status',
      );
    }
  }

  async updateRequestStepStatus(
    queryRunnerManager: EntityManager,
    requestStepId: Uuid,
    stepStatus: RequestStepStatus,
    remark: string,
  ) {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const updateResult = await requestStepStatusRepository.update(
        requestStepId,
        {
          completed_at: new Date(),
          step_status: stepStatus,
          remark: remark,
        },
      );

      if (updateResult.affected === 0) {
        throw new InternalServerErrorException(
          'Request Step updates did not affect any rows',
        );
      }
    } catch (error) {
      logError('Error updating Request Step Status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to update Request Step Status',
      );
    }
  }

  async deleteRequestStepStatus(
    queryRunnerManager: EntityManager,
    requestStepId: Uuid,
  ) {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const result = await requestStepStatusRepository.delete(requestStepId);

      if (result.affected === 0) {
        throw new InternalServerErrorException('Request Step not deleted');
      }
    } catch (error) {
      logError('Error deleting Request Step Status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to delete Request Step Status',
      );
    }
  }

  async checkIfRequestStepExists(
    queryRunnerManager: EntityManager,
    approvalLevelId: Uuid,
  ) {
    try {
      const requestStepStatusRepository = queryRunnerManager.getRepository(
        RequestStepStatusEntity,
      );

      const requestStep = await requestStepStatusRepository
        .createQueryBuilder('requestStepStatus')
        .select([
          'requestStepStatus.id',
          'requestStepStatus.approval_workflow_levels_snapshot_id',
        ])
        .where('requestStepStatus.approval_workflow_levels_snapshot_id = :id', {
          id: approvalLevelId,
        })
        .getOne();

      return requestStep;
    } catch (error) {
      logError('Error fetching request step', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch request step');
    }
  }
}
