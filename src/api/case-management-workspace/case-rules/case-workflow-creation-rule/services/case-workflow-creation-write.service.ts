import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'aws-sdk/clients/proton';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateCaseWorkflowCreationRuleDto } from '../dto/create-case-workflow-creation-rule.dto';
import { CaseWorkflowCreationActionEntity } from '../entities/case-workflow-creation-action.entity';
import { CaseWorkflowCreationConditionEntity } from '../entities/case-workflow-creation-condition.entity';
import { CaseWorkflowCreationNotificationActionEntity } from '../entities/case-workflow-creation-notification-action.entity';
import { CaseWorkflowCreationRuleEntity } from '../entities/case-workflow-creation-rule.entity';
import { UpdateCaseWorkflowCreationRuleDto } from '../dto/update-case-workflow-creation-rule.dto';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class CaseWorkflowCreationWriteService {
  private readonly logger = new Logger(CaseWorkflowCreationWriteService.name);

  async createCaseCreationRule(
    tenantConnection: DataSource,
    createData: CreateCaseWorkflowCreationRuleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const { rule_conditions, rule_actions, ...restCreateData } = createData;

      if (
        restCreateData.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        !rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Please provide rule conditions when trigger filter is FILTER CRITERIA',
        );
      }

      const caseWorkflowCreationRepository = queryRunner.manager.getRepository(
        CaseWorkflowCreationRuleEntity,
      );
      const caseWorkflowCreationConditionRepository =
        queryRunner.manager.getRepository(CaseWorkflowCreationConditionEntity);
      const caseWorkflowCreationActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowCreationActionEntity);
      const caseWorkflowCreationNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowCreationNotificationActionEntity,
        );

      if (
        restCreateData.trigger_filter === TriggerFilterType.ALL_CASES &&
        rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Cannot provide rule conditions when trigger filter is ALL_CASES',
        );
      }

      const caseWorkflowCreationResult =
        await caseWorkflowCreationRepository.insert({
          ...restCreateData,
          created: { id: user.id },
        });

      const caseWorkflowCreationId =
        caseWorkflowCreationResult.identifiers[0].id;

      if (rule_conditions) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          case_workflow_creation_id: caseWorkflowCreationId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await caseWorkflowCreationConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions) {
        const caseWorkflowCreationActionResult =
          await caseWorkflowCreationActionRepository.insert({
            case_workflow_creation_id: caseWorkflowCreationId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_creation_id: caseWorkflowCreationId,
          case_workflow_creation_action_id:
            caseWorkflowCreationActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowCreationNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow Creation Rule created successfully',
        data: { id: caseWorkflowCreationId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Case WorkFlow Creation Rule with this name already exists'
          : 'Case WorkFlow Creation Rule with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create new Case WorkFlow Creation Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async updateCaseCreationRule(
    tenantConnection: DataSource,
    caseWorkflowCreationId: Uuid,
    updateData: UpdateCaseWorkflowCreationRuleDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const caseWorkflowCreationRepository = queryRunner.manager.getRepository(
        CaseWorkflowCreationRuleEntity,
      );
      const caseWorkflowCreationConditionRepository =
        queryRunner.manager.getRepository(CaseWorkflowCreationConditionEntity);
      const caseWorkflowCreationActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowCreationActionEntity);
      const caseWorkflowCreationNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowCreationNotificationActionEntity,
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

      await caseWorkflowCreationRepository.update(caseWorkflowCreationId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (
        updateData.trigger_filter ||
        (rule_conditions && rule_conditions.length > 0)
      ) {
        const existingConditions =
          await caseWorkflowCreationConditionRepository.find({
            where: { case_workflow_creation_id: caseWorkflowCreationId },
          });

        if (existingConditions.length > 0) {
          const result = await caseWorkflowCreationConditionRepository.delete({
            case_workflow_creation_id: caseWorkflowCreationId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow Creation Rule do not exist or already deleted',
            );
          }
        }

        if (rule_conditions && rule_conditions.length > 0) {
          const ruleConditionEntities = rule_conditions.map((rule) => ({
            ...rule,
            case_workflow_creation_id: caseWorkflowCreationId,
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
          }));

          await caseWorkflowCreationConditionRepository.insert(
            ruleConditionEntities,
          );
        }
      }

      if (rule_actions) {
        const existingActions = await caseWorkflowCreationActionRepository.find(
          {
            where: { case_workflow_creation_id: caseWorkflowCreationId },
          },
        );

        if (existingActions.length > 0) {
          const result = await caseWorkflowCreationActionRepository.delete({
            case_workflow_creation_id: caseWorkflowCreationId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow Creation Rule do not exist or already deleted',
            );
          }
        }

        const caseWorkflowCreationActionResult =
          await caseWorkflowCreationActionRepository.insert({
            case_workflow_creation_id: caseWorkflowCreationId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_creation_id: caseWorkflowCreationId,
          case_workflow_creation_action_id:
            caseWorkflowCreationActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowCreationNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow Creation Rule updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Error updating Case WorkFlow Creation Rule',
        this.logger,
        error,
      );

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Case WorkFlow Creation Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }
}
