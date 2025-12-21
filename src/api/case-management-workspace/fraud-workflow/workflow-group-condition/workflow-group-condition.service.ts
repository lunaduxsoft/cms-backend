import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ManageWorkflowGroupConditionDto } from './dto/manage-workflow-group-condition.dto';
import { WorkflowGroupConditionEntity } from './entities/workflow-group-condition.entity';
import { WorkflowGroupLevelEntity } from '../workflow-group-level/entities/workflow-group-level.entity';
import { plainToInstance } from 'class-transformer';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowGroupConditionListDto } from './dto/workflow-group-condition-list.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Injectable()
export class WorkflowGroupConditionService {
  private readonly logger = new Logger(WorkflowGroupConditionService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async manageWorkflowGroupCondition(
    tenantConnection: DataSource,
    groupCondition: ManageWorkflowGroupConditionDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const workflowGroupRepository = queryRunner.manager.getRepository(
        WorkflowGroupLevelEntity,
      );
      const workflowGroupConditionRepository =
        queryRunner.manager.getRepository(WorkflowGroupConditionEntity);

      const { criteria_pattern, execute_group_action, ...restGroupCondition } =
        groupCondition;
      await workflowGroupRepository.update(groupCondition.workflow_group_id, {
        criteria_pattern: criteria_pattern,
        execute_group_action: execute_group_action,
        updated: { id: user.id },
      });

      if (restGroupCondition.isUpdate) {
        const result = await workflowGroupConditionRepository.delete({
          workflow_group: { id: groupCondition.workflow_group_id },
        });

        if (result.affected === 0) {
          throw new NotFoundException(
            'WorkFlow Group Condition do not exist or already deleted',
          );
        }
      }

      const groupConditionEntities = restGroupCondition.rules.map((rule) => ({
        ...rule,
        workflow_group: { id: groupCondition.workflow_group_id },
        column_name: rule.column_name ?? null,
        column_id: rule.column_id ?? null,
        ...(restGroupCondition.isUpdate
          ? { updated: { id: user.id } }
          : { created: { id: user.id } }),
      }));

      await workflowGroupConditionRepository.insert(groupConditionEntities);
      await queryRunner.commitTransaction();

      return { message: 'WorkFlow Group Condition set successfully' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error setting WorkFlow Group Condition', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to set Workflow Group Condition',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async getAllGroupConditions(
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupConditionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          WorkflowGroupConditionEntity,
        );
      const query = await workflowGroupConditionRepository
        .createQueryBuilder('workflowGroupCondition')
        .leftJoinAndSelect(
          'workflowGroupCondition.workflow_group',
          'workflow_group',
        )
        .leftJoinAndSelect('workflowGroupCondition.created', 'created')
        .leftJoinAndSelect('workflowGroupCondition.updated', 'updated')
        .select([
          'workflowGroupCondition',
          'workflow_group.criteria_pattern',
          'workflow_group.execute_group_action',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowGroupCondition.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflowGroupCondition.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(WorkflowGroupConditionListDto, query, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Workflow Group Conditions', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow Group Conditions',
      );
    }
  }
}
