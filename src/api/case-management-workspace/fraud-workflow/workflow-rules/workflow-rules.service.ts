import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { WorkflowRulesEntity } from './entities/workflow-rules.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ManageWorkflowRulesDto } from './dto/manage-workflow-rules.dto';
import { WorkflowEntity } from '../workflow/entities/workflow.entity';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Injectable()
export class WorkflowRulesService {
  private readonly logger = new Logger(WorkflowRulesService.name);

  async manageWorkflowRules(
    tenantConnection: DataSource,
    workflowRules: ManageWorkflowRulesDto,
    user: MinimalObjectDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const workflowRepository =
        queryRunner.manager.getRepository(WorkflowEntity);
      const workflowRulesRepository =
        queryRunner.manager.getRepository(WorkflowRulesEntity);

      const { trigger_event, criteria_pattern, ...restWorkflowRules } =
        workflowRules;

      await workflowRepository.update(workflowRules.workflow_id, {
        trigger_event: trigger_event,
        criteria_pattern: criteria_pattern,
      });

      if (workflowRules.isUpdate) {
        await workflowRulesRepository.delete({
          workflow: { id: workflowRules.workflow_id },
        });
      }

      const ruleEntities = restWorkflowRules.rules.map((rule) => ({
        ...rule,
        workflow: { id: workflowRules.workflow_id },
        column_name: rule.column_name ?? null,
        column_id: rule.column_id ?? null,
      }));

      await workflowRulesRepository.insert(ruleEntities);
      await queryRunner.commitTransaction();

      return {
        message: 'Workflow Rule set successfully',
      };
    } catch (error) {
      logError('Error setting WorkFlow Rule', this.logger, error);
      throw new InternalServerErrorException('Failed to set WorkFlow Rule');
    } finally {
      await queryRunner.release();
    }
  }
}
