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
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { CreateRequestWorkflowSubmissionRuleDto } from '../dto/create-request-workflow-submission-rule.dto';
import { RequestWorkflowSubmissionRuleEntity } from '../entities/request-workflow-submission-rule.entity';
import { RequestWorkflowSubmissionConditionEntity } from '../entities/request-workflow-submission-condition.entity';
import { RequestWorkflowSubmissionActionEntity } from '../entities/request-workflow-submission-action.entity';
import { RequestWorkflowSubmissionNotificationActionEntity } from '../entities/request-workflow-submission-notification-action.entity';
import { UpdateRequestWorkflowSubmissionRuleDto } from '../dto/update-request-workflow-submission-rule.dto';

@Injectable()
export class RequestWorkflowSubmissionWriteService {
  private readonly logger = new Logger(
    RequestWorkflowSubmissionWriteService.name,
  );

  async createRequestSubmissionRule(
    tenantConnection: DataSource,
    createData: CreateRequestWorkflowSubmissionRuleDto,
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

      const requestWorkflowSubmissionRepository =
        queryRunner.manager.getRepository(RequestWorkflowSubmissionRuleEntity);
      const requestWorkflowSubmissionConditionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionConditionEntity,
        );
      const requestWorkflowSubmissionActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionActionEntity,
        );
      const requestWorkflowSubmissionNotificationActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionNotificationActionEntity,
        );

      if (
        restCreateData.trigger_filter === TriggerFilterType.ALL_CASES &&
        rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Cannot provide rule conditions when trigger filter is ALL_CASES',
        );
      }

      const requestWorkflowSubmissionResult =
        await requestWorkflowSubmissionRepository.insert({
          ...restCreateData,
          created: { id: user.id },
        });

      const requestWorkflowSubmissionId =
        requestWorkflowSubmissionResult.identifiers[0].id;

      if (rule_conditions) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          request_workflow_submission_id: requestWorkflowSubmissionId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await requestWorkflowSubmissionConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions) {
        const requestWorkflowSubmissionActionResult =
          await requestWorkflowSubmissionActionRepository.insert({
            request_workflow_submission_id: requestWorkflowSubmissionId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          request_workflow_submission_id: requestWorkflowSubmissionId,
          request_workflow_submission_action_id:
            requestWorkflowSubmissionActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await requestWorkflowSubmissionNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Request WorkFlow Submission Rule created successfully',
        data: { id: requestWorkflowSubmissionId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Request WorkFlow Submission Rule with this name already exists'
          : 'Request WorkFlow Submission Rule with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create new Request WorkFlow Submission Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async updateRequestSubmissionRule(
    tenantConnection: DataSource,
    requestWorkflowSubmissionId: Uuid,
    updateData: UpdateRequestWorkflowSubmissionRuleDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const requestWorkflowSubmissionRepository =
        queryRunner.manager.getRepository(RequestWorkflowSubmissionRuleEntity);
      const requestWorkflowSubmissionConditionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionConditionEntity,
        );
      const requestWorkflowSubmissionActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionActionEntity,
        );
      const requestWorkflowSubmissionNotificationActionRepository =
        queryRunner.manager.getRepository(
          RequestWorkflowSubmissionNotificationActionEntity,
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

      await requestWorkflowSubmissionRepository.update(
        requestWorkflowSubmissionId,
        {
          ...restUpdateData,
          updated: { id: user.id },
        },
      );

      if (
        updateData.trigger_filter ||
        (rule_conditions && rule_conditions.length > 0)
      ) {
        const existingConditions =
          await requestWorkflowSubmissionConditionRepository.find({
            where: {
              request_workflow_submission_id: requestWorkflowSubmissionId,
            },
          });

        if (existingConditions.length > 0) {
          const result =
            await requestWorkflowSubmissionConditionRepository.delete({
              request_workflow_submission_id: requestWorkflowSubmissionId,
            });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Request WorkFlow Submission Rule do not exist or already deleted',
            );
          }
        }

        if (rule_conditions && rule_conditions.length > 0) {
          const ruleConditionEntities = rule_conditions.map((rule) => ({
            ...rule,
            request_workflow_submission_id: requestWorkflowSubmissionId,
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
          }));

          await requestWorkflowSubmissionConditionRepository.insert(
            ruleConditionEntities,
          );
        }
      }

      if (rule_actions) {
        const existingActions =
          await requestWorkflowSubmissionActionRepository.find({
            where: {
              request_workflow_submission_id: requestWorkflowSubmissionId,
            },
          });

        if (existingActions.length > 0) {
          const result = await requestWorkflowSubmissionActionRepository.delete(
            {
              request_workflow_submission_id: requestWorkflowSubmissionId,
            },
          );

          if (result.affected === 0) {
            throw new NotFoundException(
              'Request WorkFlow Submission Rule do not exist or already deleted',
            );
          }
        }

        const requestWorkflowSubmissionActionResult =
          await requestWorkflowSubmissionActionRepository.insert({
            request_workflow_submission_id: requestWorkflowSubmissionId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          request_workflow_submission_id: requestWorkflowSubmissionId,
          request_workflow_submission_action_id:
            requestWorkflowSubmissionActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await requestWorkflowSubmissionNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Request WorkFlow Submission Rule updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Error updating Request WorkFlow Submission Rule',
        this.logger,
        error,
      );

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Request WorkFlow Submission Rule',
          );
    } finally {
      await queryRunner.release();
    }
  }
}
