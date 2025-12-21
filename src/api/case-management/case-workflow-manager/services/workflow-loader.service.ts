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
import { FraudWorkflowSnapshotDto } from '../dto/fraud-workflow-snapshot.dto';
import { CaseWorkflowEntity } from '../entities/case-workflow.entity';
import { WorkflowEntity } from 'src/api/case-management-workspace/fraud-workflow/workflow/entities/workflow.entity';

@Injectable()
export class WorkflowLoaderService {
  private readonly logger = new Logger(WorkflowLoaderService.name);

  async loadWorkflow(
    queryRunnerManager: EntityManager,
    workflowId: Uuid,
  ): Promise<WorkflowEntity> {
    try {
      const workflowRepository =
        queryRunnerManager.getRepository(WorkflowEntity);

      const workflow = await workflowRepository
        .createQueryBuilder('workflow')
        .leftJoinAndSelect(
          'workflow.workflow_group_level',
          'workflow_group_level',
        )
        .leftJoinAndSelect('workflow_group_level.group', 'group')
        .leftJoinAndSelect(
          'workflow_group_level.workflow_user_level',
          'workflow_user_level',
        )
        .leftJoinAndSelect(
          'workflow_user_level.workflow_user_level_tat',
          'workflow_user_level_tat',
        )
        .leftJoinAndSelect(
          'workflow_user_level.workflow_user_update_case_config',
          'workflow_user_update_case_config',
        )
        .leftJoinAndSelect(
          'workflow_group_level.workflow_group_condition',
          'workflow_group_condition',
        )
        .leftJoinAndSelect(
          'workflow_group_level.workflow_group_document',
          'workflow_group_document',
          'workflow_group_document.is_active = :active',
          { active: true },
        )
        .where('workflow.id = :id', { id: workflowId })
        .select([
          'workflow.id',
          'workflow.name',
          'workflow.description',
          'workflow.sequence_order',
          'workflow.trigger_event',
          'workflow.criteria_pattern',
          'workflow_group_level.id',
          'workflow_group_level.sequence_order',
          'workflow_group_level.criteria_pattern',
          'workflow_group_level.execute_group_action',
          'workflow_group_level.config',
          'group.id',
          'workflow_user_level.id',
          'workflow_user_level.sequence_order',
          'workflow_user_level.isEnabled',
          'workflow_user_level.assigned_actor',
          'workflow_user_level.assigned_role',
          'workflow_user_level.user_id',
          'workflow_user_level.set_cta_config',
          'workflow_user_level.set_cta',
          'workflow_user_level_tat.id',
          'workflow_user_level_tat.tat_days',
          'workflow_user_update_case_config.id',
          'workflow_user_update_case_config.case_status_id',
          'workflow_user_update_case_config.case_sub_status_id',
          'workflow_group_condition.id',
          'workflow_group_condition.sequence_order',
          'workflow_group_condition.logical_operator',
          'workflow_group_condition.column_name',
          'workflow_group_condition.column_id',
          'workflow_group_condition.operator',
          'workflow_group_condition.values',
          'workflow_group_document.id',
          'workflow_group_document.name',
          'workflow_group_document.description',
          'workflow_group_document.isMandatory',
        ])
        .andWhere('workflow_user_level.isEnabled = TRUE')
        .orderBy('workflow_group_level.sequence_order', 'ASC')
        .addOrderBy('workflow_user_level.sequence_order', 'ASC')
        .getOne();

      if (!workflow) {
        throw new NotFoundException(
          `Workflow with ID ${workflowId} does not exist`,
        );
      }
      return plainToInstance(WorkflowEntity, workflow);
    } catch (error) {
      logError(
        `Error fetching workflow with id : ${workflowId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch workflow');
    }
  }

  async loadCaseWorkflowSnapshot(
    queryRunnerManager: EntityManager,
    caseId: Uuid,
  ): Promise<FraudWorkflowSnapshotDto> {
    try {
      const caseWorkflowRepository =
        queryRunnerManager.getRepository(CaseWorkflowEntity);

      const caseWorkflow = await caseWorkflowRepository
        .createQueryBuilder('case_workflow')
        .leftJoinAndSelect('case_workflow.case_group_level', 'case_group_level')
        .leftJoinAndSelect(
          'case_group_level.case_user_level',
          'case_user_level',
        )
        .leftJoinAndSelect(
          'case_group_level.case_group_condition',
          'case_group_condition',
        )
        .select([
          'case_workflow.id',
          'case_workflow.case_id',
          'case_group_level.id',
          'case_group_level.group_id',
          'case_group_level.sequence_order',
          'case_group_level.criteria_pattern',
          'case_group_level.execute_group_action',
          'case_user_level.id',
          'case_user_level.sequence_order',
          'case_user_level.assigned_actor',
          'case_user_level.assigned_role',
          'case_user_level.assigned_user_id',
          'case_user_level.set_cta_config',
        ])
        .where('case_workflow.case_id = :id', { id: caseId })
        .andWhere('case_group_level.sequence_order = :sequence', {
          sequence: 1,
        })
        .andWhere('case_user_level.sequence_order = :sequence', {
          sequence: 1,
        })
        // .orderBy('case_group_level.sequence_order', 'ASC')
        // .addOrderBy('case_user_level.sequence_order', 'ASC')
        .getOne();

      if (!caseWorkflow) {
        throw new NotFoundException(
          `Workflow for case ID ${caseId} does not exists`,
        );
      }

      return plainToInstance(FraudWorkflowSnapshotDto, caseWorkflow, {
        excludeExtraneousValues: true,
      });
    } catch (error) {
      logError(
        `Error fetching Case Worfklow for Case with id : ${caseId}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to fetch Case Worfklow');
    }
  }
}
