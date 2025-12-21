import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';
import {
  RuleTriggerType,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, In } from 'typeorm';
import { CreateCaseWorkflowUpdateRuleDto } from '../dto/create-case-workflow-update-rule.dto';
import { CaseWorkflowUpdateActionEntity } from '../entities/case-workflow-update-action.entity';
import { CaseWorkflowUpdateConditionEntity } from '../entities/case-workflow-update-condition.entity';
import { CaseWorkflowUpdateNotificationActionEntity } from '../entities/case-workflow-update-notification-action.entity';
import { CaseWorkflowUpdateRuleEntity } from '../entities/case-workflow-update-rule.entity';
import { CaseWorkflowUpdateTriggerConditionEntity } from '../entities/case-workflow-update-trigger-condition.entity';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { UpdateCaseWorkflowUpdateRuleDto } from '../dto/update-case-workflow-update-rule.dto';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class CaseWorkflowUpdateWriteService {
  private readonly logger = new Logger(CaseWorkflowUpdateWriteService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createCaseUpdateRule(
    tenantConnection: DataSource,
    createData: CreateCaseWorkflowUpdateRuleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const caseWorkflowUpdateRepository = queryRunner.manager.getRepository(
        CaseWorkflowUpdateRuleEntity,
      );

      const caseWorkflowUpdateTriggerConditionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowUpdateTriggerConditionEntity,
        );

      const caseWorkflowUpdateConditionRepository =
        queryRunner.manager.getRepository(CaseWorkflowUpdateConditionEntity);

      const caseWorkflowUpdateActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowUpdateActionEntity);

      const caseWorkflowUpdateNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowUpdateNotificationActionEntity,
        );

      const {
        rule_trigger_conditions,
        rule_conditions,
        rule_actions,
        ...restCreateData
      } = createData;

      if (
        restCreateData.rule_trigger === RuleTriggerType.TRIGGER_CONDITION &&
        !rule_trigger_conditions
      ) {
        throw new BadRequestException(
          'Please provide  rule trigger conditions when trigger type is set to condition',
        );
      }

      const caseWorkflowUpdateResult =
        await caseWorkflowUpdateRepository.insert({
          ...restCreateData,
          created: { id: user.id },
        });

      const caseWorkflowUpdateId = caseWorkflowUpdateResult.identifiers[0].id;

      if (rule_trigger_conditions) {
        await caseWorkflowUpdateTriggerConditionRepository.insert({
          case_workflow_update_id: caseWorkflowUpdateId,
          ...rule_trigger_conditions,
        });
      }

      if (rule_conditions && rule_conditions.length > 0) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          case_workflow_update_id: caseWorkflowUpdateId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await caseWorkflowUpdateConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions && rule_actions.length > 0) {
        const caseWorkflowUpdateActionResult =
          await caseWorkflowUpdateActionRepository.insert({
            case_workflow_update_id: caseWorkflowUpdateId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_update_id: caseWorkflowUpdateId,
          case_workflow_update_action_id:
            caseWorkflowUpdateActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowUpdateNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow Update Rule created successfully',
        data: { id: caseWorkflowUpdateId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Case WorkFlow Update Rule with this name already exists'
          : 'Case WorkFlow Update Rule with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create new Case WorkFlow Update Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async updateCaseUpdateRule(
    tenantConnection: DataSource,
    caseWorkflowUpdateId: Uuid,
    updateData: UpdateCaseWorkflowUpdateRuleDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const caseWorkflowUpdateRepository = queryRunner.manager.getRepository(
        CaseWorkflowUpdateRuleEntity,
      );
      const caseWorkflowUpdateTriggerConditionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowUpdateTriggerConditionEntity,
        );
      const caseWorkflowUpdateConditionRepository =
        queryRunner.manager.getRepository(CaseWorkflowUpdateConditionEntity);
      const caseWorkflowUpdateActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowUpdateActionEntity);
      const caseWorkflowUpdateNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowUpdateNotificationActionEntity,
        );

      const {
        rule_trigger_conditions,
        rule_conditions,
        rule_actions,
        ...restUpdateData
      } = updateData;

      if (
        restUpdateData.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        !rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Please provide rule conditions when trigger filter is FILTER CRITERIA',
        );
      }

      await caseWorkflowUpdateRepository.update(caseWorkflowUpdateId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (updateData.rule_trigger || rule_trigger_conditions) {
        const existingTriggerConditions =
          await caseWorkflowUpdateTriggerConditionRepository.findOne({
            where: { case_workflow_update_id: caseWorkflowUpdateId },
          });

        if (existingTriggerConditions) {
          const result =
            await caseWorkflowUpdateTriggerConditionRepository.delete({
              case_workflow_update_id: caseWorkflowUpdateId,
            });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow Update trigger condition do not exist or already deleted',
            );
          }
        }

        if (rule_trigger_conditions) {
          await caseWorkflowUpdateTriggerConditionRepository.insert({
            case_workflow_update_id: caseWorkflowUpdateId,
            ...rule_trigger_conditions,
          });
        }
      }

      if (
        updateData.trigger_filter ||
        (rule_conditions && rule_conditions.length > 0)
      ) {
        const existingConditions =
          await caseWorkflowUpdateConditionRepository.find({
            where: { case_workflow_update_id: caseWorkflowUpdateId },
          });

        if (existingConditions.length > 0) {
          const result = await caseWorkflowUpdateConditionRepository.delete({
            case_workflow_update_id: caseWorkflowUpdateId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow Update rule condition do not exist or already deleted',
            );
          }
        }

        if (rule_conditions && rule_conditions.length > 0) {
          const ruleConditionEntities = rule_conditions.map((rule) => ({
            ...rule,
            case_workflow_update_id: caseWorkflowUpdateId,
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
          }));

          await caseWorkflowUpdateConditionRepository.insert(
            ruleConditionEntities,
          );
        }
      }

      if (rule_actions && rule_actions.length > 0) {
        const existingActions = await caseWorkflowUpdateActionRepository.find({
          where: { case_workflow_update_id: caseWorkflowUpdateId },
        });

        if (existingActions.length > 0) {
          const result = await caseWorkflowUpdateActionRepository.delete({
            case_workflow_update_id: caseWorkflowUpdateId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow Update rule Action do not exist or already deleted',
            );
          }
        }

        const caseWorkflowUpdateActionResult =
          await caseWorkflowUpdateActionRepository.insert({
            case_workflow_update_id: caseWorkflowUpdateId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_update_id: caseWorkflowUpdateId,
          case_workflow_update_action_id:
            caseWorkflowUpdateActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowUpdateNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow Update Rule updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Error updating new Case WorkFlow Update Rule',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to update Case WorkFlow Update Rule',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async reorderCaseWorkflowUpdateRule(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(CaseWorkflowUpdateRuleEntity)
        .createQueryBuilder('caseWorkflowUpdateRule')
        .where('caseWorkflowUpdateRule.id = :id', { id: reorderedWorflow.id })
        .select([
          'caseWorkflowUpdateRule.id as id',
          'caseWorkflowUpdateRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Case WorkFlow Update Rule with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(CaseWorkflowUpdateRuleEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(CaseWorkflowUpdateRuleEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      } else if (newOrder < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(CaseWorkflowUpdateRuleEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(CaseWorkflowUpdateRuleEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Case WorkFlow Update Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error re ordering Case WorkFlow Update Rule`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        `Failed to re order Case WorkFlow Update Rule :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIds: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowUpdateRuleEntity,
        );
      const result = await caseWorkflowUpdateRepository.update(
        { id: In(updateIds.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }
      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error toggling status for IDs ${updateIds}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }
}
