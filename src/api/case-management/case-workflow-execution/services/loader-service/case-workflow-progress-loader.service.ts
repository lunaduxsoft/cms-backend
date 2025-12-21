import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { Uuid } from 'src/common/types/common.type';
import { CaseAssignmentEntity } from '../../../case/entities/case-assignment.entity';
import { plainToInstance } from 'class-transformer';
import { ActiveCaseStepDto } from '../../dto/case-workflow-progress/case-active-step.dto';
import { CaseStepStatusEntity } from '../../entities/case-step-status.entity';

@Injectable()
export class CaseWorkflowProgressLoaderService {
  private readonly logger = new Logger(CaseWorkflowProgressLoaderService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async fetchWorkflowProgress(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CaseEntity> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );
      const caseWorkflow = await caseRepository
        .createQueryBuilder('case')
        .leftJoinAndSelect('case.case_workflow', 'case_workflow')
        .leftJoinAndSelect('case_workflow.case_group_level', 'case_group_level')
        .leftJoinAndSelect('case_group_level.group', 'group')
        .leftJoinAndSelect(
          'case_group_level.case_user_level',
          'case_user_level',
        )
        .leftJoinAndSelect('case_user_level.case_user_tat', 'case_user_tat')
        .leftJoinAndSelect('case_user_level.assigned_user', 'assigned_user')
        .leftJoinAndSelect(
          'case_user_level.case_step_status',
          'case_step_status',
        )
        .select([
          'case.id',
          'case_workflow.id',
          'case_group_level.id',
          'case_group_level.sequence_order',
          'group.name',
          'case_user_level.id',
          'case_user_level.sequence_order',
          'case_user_level.assigned_actor',
          'case_user_level.assigned_role',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'case_user_tat.tat_days',
          'case_user_tat.tat_due_date',
          'case_user_tat.tat_status',
          'case_step_status.step_status',
          'case_step_status.started_at',
          'case_step_status.completed_at',
        ])
        .where('case.id = :id', { id: caseId })
        .orderBy('case_group_level.sequence_order', 'ASC')
        .addOrderBy('case_user_level.sequence_order', 'ASC')
        .getOne();

      if (!caseWorkflow) {
        throw new NotFoundException(
          'No workflow group levels found for this case',
        );
      }

      return caseWorkflow;
    } catch (error) {
      logError(
        `Error fetching full workflow progress for caseId=${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch workflow progress for the case.',
          );
    }
  }

  async fetchActiveGroupLevels(
    tenantConnection: DataSource,
    caseId: string,
  ): Promise<CaseAssignmentEntity[]> {
    try {
      const caseAssignmentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseAssignmentEntity,
      );

      const activeGroupLevel = await caseAssignmentRepository
        .createQueryBuilder('caseAssignment')
        .leftJoinAndSelect(
          'caseAssignment.case_group_level',
          'case_group_level',
        )
        .leftJoinAndSelect(
          'case_group_level.latest_case_step_status',
          'latest_group_case_step_status',
        )
        .leftJoinAndSelect('case_group_level.group', 'group')
        .leftJoinAndSelect(
          'case_group_level.case_user_level',
          'case_user_level',
        )
        .leftJoinAndSelect('case_user_level.assigned_user', 'assigned_user')
        .leftJoinAndSelect('case_user_level.case_user_tat', 'case_user_tat')
        .leftJoinAndSelect(
          'case_user_level.latest_case_step_status',
          'latest_case_step_status',
        )
        .select([
          'caseAssignment.id',
          'caseAssignment.case_id',
          'case_group_level.id',
          'case_group_level.sequence_order',
          'case_group_level.config',
          'group.id',
          'group.name',
          'latest_group_case_step_status.id',
          'latest_group_case_step_status.step_status',
          'latest_group_case_step_status.started_at',
          'latest_group_case_step_status.completed_at',
          'case_user_level.id',
          'case_user_level.sequence_order',
          'case_user_level.assigned_role',
          'case_user_level.assigned_user_id',
          'case_user_level.set_cta_config',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'case_user_tat.tat_days',
          'case_user_tat.tat_due_date',
          'case_user_tat.tat_status',
          'latest_case_step_status.id',
          'latest_case_step_status.step_status',
          'latest_case_step_status.started_at',
          'latest_case_step_status.completed_at',
        ])
        .where('caseAssignment.case_id = :caseId', { caseId })
        .andWhere('caseAssignment.is_active = :status', { status: true })
        .orderBy('case_user_level.sequence_order', 'ASC')
        .getMany();

      if (!activeGroupLevel.length) {
        throw new NotFoundException(
          'No active workflow group level found for this case',
        );
      }

      // this.logger.debug(
      //   'activeGroupLevel :',
      //   JSON.stringify(activeGroupLevel, null, 2),
      // );

      const deduplicateGroupLevels = Object.values(
        activeGroupLevel.reduce(
          (acc, curr) => {
            const groupId = curr.case_group_level?.id;
            if (!acc[groupId]) acc[groupId] = curr;
            return acc;
          },
          {} as Record<string, CaseAssignmentEntity>,
        ),
      );

      return deduplicateGroupLevels;
    } catch (error) {
      logError(`Error fetching active group levels`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch active workflow levels.',
          );
    }
  }

  async loadActiveCaseStep(
    queryRunnerManager: EntityManager,
    case_step_id: Uuid,
  ): Promise<ActiveCaseStepDto> {
    try {
      const caseStepStatusRepository =
        queryRunnerManager.getRepository(CaseStepStatusEntity);

      const activeCaseStep = await caseStepStatusRepository
        .createQueryBuilder('case_step')
        .leftJoinAndSelect('case_step.case_group_level', 'case_group_level')
        .leftJoinAndSelect('case_step.case_user_level', 'case_user_level')
        .leftJoinAndSelect(
          'case_group_level.case_group_document',
          'case_group_document',
        )
        .select([
          'case_step.id',
          'case_step.case_id',
          'case_step.case_group_level_id',
          'case_step.case_user_level_id',
          'case_step.assigned_user_id',
          'case_step.step_status',
          'case_step.previous_step_id',
          'case_step.previous_assigned_user_id',
          'case_group_level.case_workflow_id',
          'case_group_level.group_id',
          'case_group_level.sequence_order',
          'case_user_level.sequence_order',
          'case_group_document.id',
          'case_group_document.name',
          'case_group_document.isMandatory',
        ])
        .where('case_step.id = :id', { id: case_step_id })
        .orderBy('case_group_level.sequence_order', 'ASC')
        .addOrderBy('case_user_level.sequence_order', 'ASC')
        .getOne();

      if (!activeCaseStep) {
        throw new NotFoundException(`No active workflow step found`);
      }
      return plainToInstance(ActiveCaseStepDto, activeCaseStep, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError(`Error fetching active step in case `, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch active case step');
    }
  }
}
