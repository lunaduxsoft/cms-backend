import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RequestWorkflowActionType } from 'src/constants/enums/request-management/request-workflow.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateRequestWorkflowUpdateRuleDto } from '../dto/create-request-workflow-update-rule.dto';
import { RequestWorkflowUpdateActionEntity } from '../entities/request-workflow-update-action.entity';
import { RequestWorkflowUpdateConditionEntity } from '../entities/request-workflow-update-condition.entity';
import { RequestWorkflowUpdateNotificationActionEntity } from '../entities/request-workflow-update-notification-action.entity';
import { RequestWorkflowUpdateRuleEntity } from '../entities/request-workflow-update-rule.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdateRequestWorkflowUpdateRuleDto } from '../dto/update-request-workflow-update-rule.dto';
import { Uuid } from 'src/common/types/common.type';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

@Injectable()
export class RequestWorkflowUpdateWriteService {
  private readonly logger = new Logger(RequestWorkflowUpdateWriteService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createRequestUpdateRule(
    tenantConnection: DataSource,
    createData: CreateRequestWorkflowUpdateRuleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const requestWorkflowUpdateRepository = queryRunner.manager.getRepository(
        RequestWorkflowUpdateRuleEntity,
      );

      const requestWorkflowUpdateConditionRepository =
        queryRunner.manager.getRepository(RequestWorkflowUpdateConditionEntity);

      const requestWorkflowUpdateActionRepository =
        queryRunner.manager.getRepository(RequestWorkflowUpdateActionEntity);

      const requestWorkflowUpdateNotificationActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowUpdateNotificationActionEntity,
        );

      const { rule_conditions, rule_actions, ...restCreateData } = createData;

      const requestWorkflowUpdateResult =
        await requestWorkflowUpdateRepository.insert({
          ...restCreateData,
          created: { id: user.id },
        });

      const requestWorkflowUpdateId =
        requestWorkflowUpdateResult.identifiers[0].id;

      if (rule_conditions && rule_conditions.length > 0) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          request_workflow_update_id: requestWorkflowUpdateId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await requestWorkflowUpdateConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions && rule_actions.length > 0) {
        const requestWorkflowUpdateActionResult =
          await requestWorkflowUpdateActionRepository.insert({
            request_workflow_update_id: requestWorkflowUpdateId,
            action_type: RequestWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          request_workflow_update_id: requestWorkflowUpdateId,
          request_workflow_update_action_id:
            requestWorkflowUpdateActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await requestWorkflowUpdateNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Request WorkFlow Update Rule created successfully',
        data: { id: requestWorkflowUpdateId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Request WorkFlow Update Rule with this name already exists'
          : 'Request WorkFlow Update Rule with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create new Request WorkFlow Update Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async updateRequestUpdateRule(
    tenantConnection: DataSource,
    requestWorkflowUpdateId: Uuid,
    updateData: UpdateRequestWorkflowUpdateRuleDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const requestWorkflowUpdateRepository = queryRunner.manager.getRepository(
        RequestWorkflowUpdateRuleEntity,
      );

      const requestWorkflowUpdateConditionRepository =
        queryRunner.manager.getRepository(RequestWorkflowUpdateConditionEntity);
      const requestWorkflowUpdateActionRepository =
        queryRunner.manager.getRepository(RequestWorkflowUpdateActionEntity);
      const requestWorkflowUpdateNotificationActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowUpdateNotificationActionEntity,
        );

      const { rule_conditions, rule_actions, ...restUpdateData } = updateData;

      if (
        restUpdateData.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        !rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Please provide rule conditions when trigger filter is FILTER CRITERIA',
        );
      }

      await requestWorkflowUpdateRepository.update(requestWorkflowUpdateId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (
        updateData.trigger_filter ||
        (rule_conditions && rule_conditions.length > 0)
      ) {
        const existingConditions =
          await requestWorkflowUpdateConditionRepository.find({
            where: { request_workflow_update_id: requestWorkflowUpdateId },
          });

        if (existingConditions.length > 0) {
          const result = await requestWorkflowUpdateConditionRepository.delete({
            request_workflow_update_id: requestWorkflowUpdateId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Request WorkFlow Update rule condition do not exist or already deleted',
            );
          }
        }

        if (rule_conditions && rule_conditions.length > 0) {
          const ruleConditionEntities = rule_conditions.map((rule) => ({
            ...rule,
            request_workflow_update_id: requestWorkflowUpdateId,
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
          }));

          await requestWorkflowUpdateConditionRepository.insert(
            ruleConditionEntities,
          );
        }
      }

      if (rule_actions && rule_actions.length > 0) {
        const existingActions =
          await requestWorkflowUpdateActionRepository.find({
            where: { request_workflow_update_id: requestWorkflowUpdateId },
          });

        if (existingActions.length > 0) {
          const result = await requestWorkflowUpdateActionRepository.delete({
            request_workflow_update_id: requestWorkflowUpdateId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Request WorkFlow Update rule Action do not exist or already deleted',
            );
          }
        }

        const requestWorkflowUpdateActionResult =
          await requestWorkflowUpdateActionRepository.insert({
            request_workflow_update_id: requestWorkflowUpdateId,
            action_type: RequestWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          request_workflow_update_id: requestWorkflowUpdateId,
          request_workflow_update_action_id:
            requestWorkflowUpdateActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await requestWorkflowUpdateNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Request WorkFlow Update Rule updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Error updating new Request WorkFlow Update Rule',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to update Request WorkFlow Update Rule',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async reorderRequestWorkflowUpdateRule(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(RequestWorkflowUpdateRuleEntity)
        .createQueryBuilder('requestWorkflowUpdateRule')
        .where('requestWorkflowUpdateRule.id = :id', {
          id: reorderedWorflow.id,
        })
        .select([
          'requestWorkflowUpdateRule.id as id',
          'requestWorkflowUpdateRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Request WorkFlow Update Rule with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(RequestWorkflowUpdateRuleEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(RequestWorkflowUpdateRuleEntity)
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
          .update(RequestWorkflowUpdateRuleEntity)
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
        .update(RequestWorkflowUpdateRuleEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Request WorkFlow Update Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error re ordering Request WorkFlow Update Rule`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        `Failed to re order Request WorkFlow Update Rule :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }
}
