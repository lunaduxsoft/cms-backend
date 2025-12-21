import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { ApprovalWorkflowLevelsSnapshotEntity } from 'src/api/request-management/request-approval-workflow-manager/entities/approval-workflow-levels-snapshot.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager, InsertResult } from 'typeorm';
import { ActiveRequestStepDto } from '../../dto/active-request-step.dto';
import { ApprovalLevelSnapshotDto } from '../../dto/approval-level-snapshot.dto';
import { Uuid } from 'src/common/types/common.type';
import { CreateApprovalSnapshotLevelDto } from '../../dto/create-approval-snapshot-level.dto';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

@Injectable()
export class ApprovalWorkflowLevelsSnapshotService {
  private readonly logger = new Logger(
    ApprovalWorkflowLevelsSnapshotService.name,
  );

  async insertNewApprovalLevel(
    queryRunnerManager: EntityManager,
    createApprovalLevel: CreateApprovalSnapshotLevelDto,
    currentSequenceOrder?: number,
  ): Promise<Uuid> {
    try {
      let approvalLevel: InsertResult;
      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );
      if (createApprovalLevel.approver_type === ApproverType.SUBMITTER) {
        approvalLevel = await approvalLevelSnapshotRepository.insert({
          sequence_order: 0,
          approver_type: ApproverType.SUBMITTER,
          request_id: createApprovalLevel.request_id,
          approval_workflow_snapshot_id:
            createApprovalLevel.approval_workflow_snapshot_id,
          assigned_user_id: createApprovalLevel.assigned_user_id,
        });
      } else if (createApprovalLevel.approver_type === ApproverType.MANUAL) {
        await approvalLevelSnapshotRepository
          .createQueryBuilder()
          .update(ApprovalWorkflowLevelsSnapshotEntity)
          .set({ sequence_order: () => '"sequence_order" + 1' })
          .where('request_id = :requestId', {
            requestId: createApprovalLevel.request_id,
          })
          .andWhere('approval_workflow_snapshot_id = :workflowSnapshotId', {
            workflowSnapshotId:
              createApprovalLevel.approval_workflow_snapshot_id,
          })
          .andWhere('sequence_order > :currentSequenceOrder', {
            currentSequenceOrder,
          })
          .execute();

        approvalLevel = await approvalLevelSnapshotRepository.insert({
          request_id: createApprovalLevel.request_id,
          approval_workflow_snapshot_id:
            createApprovalLevel.approval_workflow_snapshot_id,
          sequence_order: currentSequenceOrder + 1,
          approver_type: ApproverType.MANUAL,
          assigned_user_id: createApprovalLevel.assigned_user_id,
        });
      }
      return approvalLevel.identifiers[0].id;
    } catch (error) {
      logError('Error inserting new approval level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to insert new approval level',
          );
    }
  }

  async getSpecificApprovalLevel({
    queryRunnerManager,
    requestId,
    sequenceOrder,
  }: {
    queryRunnerManager: EntityManager;
    requestId: Uuid;
    sequenceOrder: number;
  }): Promise<ApprovalLevelSnapshotDto> {
    try {
      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const firstApprovalLevel = await approvalLevelSnapshotRepository
        .createQueryBuilder('approvalLevel')
        .select([
          'approvalLevel.id',
          'approvalLevel.approval_workflow_snapshot_id',
          'approvalLevel.assigned_user_id',
          'approvalLevel.approver_type',
        ])
        .where('approvalLevel.request_id = :requestId', {
          requestId,
        })
        .andWhere('approvalLevel.sequence_order =:sequenceOrder', {
          sequenceOrder: sequenceOrder,
        })
        .getOne();

      if (!firstApprovalLevel) {
        throw new NotFoundException(
          'No first aproval level found in current approval workflow',
        );
      }

      return plainToInstance(ApprovalLevelSnapshotDto, firstApprovalLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching first approval level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch first approval level',
          );
    }
  }

  async getNextApprovalLevel(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
  ): Promise<ApprovalLevelSnapshotDto> {
    try {
      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const currentApprovalLevelSequence =
        activeRequestStep.approval_workflow_levels_snapshot.sequence_order;
      const approvalWorkflowId =
        activeRequestStep.approval_workflow_levels_snapshot
          .approval_workflow_snapshot_id;

      const nextApprovalLevel = await approvalLevelSnapshotRepository
        .createQueryBuilder('approvalLevel')
        .select([
          'approvalLevel.id',
          'approvalLevel.approval_workflow_snapshot_id',
          'approvalLevel.assigned_user_id',
          'approvalLevel.approver_type',
        ])
        .where(
          'approvalLevel.approval_workflow_snapshot_id = :approvalWorkflowId',
          {
            approvalWorkflowId,
          },
        )
        .andWhere('approvalLevel.sequence_order > :currentSequenceOrder', {
          currentSequenceOrder: currentApprovalLevelSequence,
        })
        .orderBy('approvalLevel.sequence_order', 'ASC')
        .getOne();

      if (!nextApprovalLevel) {
        throw new NotFoundException(
          'No next aproval level found in current approval workflow',
        );
      }

      return plainToInstance(ApprovalLevelSnapshotDto, nextApprovalLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching next approval level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch next approval level',
          );
    }
  }

  async isLastApprovalLevel({
    queryRunnerManager,
    requestId,
    approvalWorkflowSnapshotId,
    currentSequenceOrder,
  }: {
    queryRunnerManager: EntityManager;
    requestId: Uuid;
    approvalWorkflowSnapshotId: Uuid;
    currentSequenceOrder: number;
  }): Promise<boolean> {
    try {
      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );

      const maxLevel = await approvalLevelSnapshotRepository
        .createQueryBuilder('approvalLevel')
        .select('MAX(approvalLevel.sequence_order)', 'max')
        .where('approvalLevel.request_id = :requestId', { requestId })
        .andWhere(
          'approvalLevel.approval_workflow_snapshot_id = :approvalWorkflowSnapshotId',
          {
            approvalWorkflowSnapshotId,
          },
        )
        .getRawOne<{ max: number }>();

      return currentSequenceOrder === Number(maxLevel?.max ?? 0);
    } catch (error) {
      logError('Error checking last approval level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch last approval level',
          );
    }
  }

  async getPreviousApprovalLevel(
    queryRunnerManager: EntityManager,
    activeRequestStep: ActiveRequestStepDto,
  ): Promise<ApprovalLevelSnapshotDto> {
    try {
      const approvalLevelSnapshotRepository = queryRunnerManager.getRepository(
        ApprovalWorkflowLevelsSnapshotEntity,
      );
      const currentApprovalLevelSequence =
        activeRequestStep.approval_workflow_levels_snapshot.sequence_order;
      const approvalWorkflowId =
        activeRequestStep.approval_workflow_levels_snapshot
          .approval_workflow_snapshot_id;

      const previousApprovalLevel = await approvalLevelSnapshotRepository
        .createQueryBuilder('approvalLevel')
        .select([
          'approvalLevel.id',
          'approvalLevel.approval_workflow_snapshot_id',
          'approvalLevel.assigned_user_id',
          'approvalLevel.approver_type',
        ])
        .where(
          'approvalLevel.approval_workflow_snapshot_id = :approvalWorkflowId',
          {
            approvalWorkflowId,
          },
        )
        .andWhere('approvalLevel.sequence_order < :currentSequenceOrder', {
          currentSequenceOrder: currentApprovalLevelSequence,
        })
        .orderBy('approvalLevel.sequence_order', 'DESC')
        .getOne();

      if (!previousApprovalLevel) {
        throw new NotFoundException(
          'No previous approval level found in current group',
        );
      }

      return plainToInstance(ApprovalLevelSnapshotDto, previousApprovalLevel, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError('Error fetching previous approval level', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch previous approval level',
          );
    }
  }
}
