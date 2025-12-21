import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { EntityManager } from 'typeorm';
import { CaseStepStatusEntity } from '../entities/case-step-status.entity';
import { Uuid } from 'src/common/types/common.type';
import { ActiveCaseStepDto } from '../dto/case-workflow-progress/case-active-step.dto';
import { CaseUserLevelDto } from '../dto/case-user-level/case-user-level.dto';
import { CaseWorkflowUserLevelEntity } from '../../case-workflow-manager/entities/case-workflow-user-level.entity';

@Injectable()
export class CaseStepStatusService {
  private readonly logger = new Logger(CaseStepStatusService.name);

  async updateCaseStepStatus(
    queryRunnerManager: EntityManager,
    stepId: Uuid,
    stepStatus: CaseStepStatus,
  ) {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const updateResult = await caseStepStatusRepository.update(stepId, {
        completed_at: new Date(),
        step_status: stepStatus,
      });

      if (updateResult.affected === 0) {
        throw new InternalServerErrorException(
          'Step updates did not affect any rows',
        );
      }
    } catch (error) {
      logError('Error updating Case Step Status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to update case step status',
      );
    }
  }

  async insertCaseStep(
    queryRunnerManager: EntityManager,
    activeCaseStep: ActiveCaseStepDto,
    userLevel: CaseUserLevelDto,
    stepStatus: CaseStepStatus,
  ) {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const caseUserLevelRepository = queryRunnerManager.getRepository(
        CaseWorkflowUserLevelEntity,
      );

      const caseStepStatusResult = await caseStepStatusRepository.insert({
        case_id: activeCaseStep.case_id,
        case_group_level_id: userLevel.case_group_level_id,
        case_user_level_id: userLevel.id,
        assigned_user_id: userLevel.assigned_user_id ?? null,
        previous_step_id: activeCaseStep.id,
        previous_assigned_user_id: activeCaseStep.assigned_user_id,
        step_status: stepStatus,
      });

      const caseStepId = caseStepStatusResult.identifiers[0].id;

      await caseUserLevelRepository.update(userLevel.id, {
        latest_case_step_status_id: caseStepId,
      });
    } catch (error) {
      logError('Error inserting Case Step Status', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to insert case step status',
      );
    }
  }

  async checkIfStepExists(
    queryRunnerManager: EntityManager,
    userLevelId: Uuid,
  ) {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const caseStep = await caseStepStatusRepository
        .createQueryBuilder('caseStepStatus')
        .select(['caseStepStatus.id', 'caseStepStatus.case_user_level_id'])
        .where('caseStepStatus.case_user_level_id = :id', {
          id: userLevelId,
        })
        .getOne();

      return caseStep;
    } catch (error) {
      logError('Error fetching case step', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch case step');
    }
  }

  async updateCaseStepStatusByUserLevel(
    queryRunnerManager: EntityManager,
    userLevelId: Uuid,
    stepStatus: CaseStepStatus,
  ) {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const updateResult = await caseStepStatusRepository.update(
        { case_user_level_id: userLevelId },
        {
          completed_at: new Date(),
          step_status: stepStatus,
        },
      );

      if (updateResult.affected === 0) {
        throw new InternalServerErrorException(
          'Step updates did not affect any rows',
        );
      }
    } catch (error) {
      logError(
        'Error updating Case Step Status By User Level',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to update case step status',
      );
    }
  }
}
