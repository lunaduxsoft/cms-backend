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
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { CreateApprovalWorkflowDto } from '../dto/ create-approval-workflow.dto';
import { ApprovalWorkflowEntity } from '../entities/approval-workflow.entity';
import { ApprovalWorkflowConditionEntity } from '../entities/approval-workflow-condition.entity';
import { Uuid } from 'src/common/types/common.type';
import { UpdateApprovalWorkflowDto } from '../dto/update-approval-workflow.dto';
import { ApprovalWorkflowLevelsEntity } from '../entities/approval-workflow-levels.entity';

@Injectable()
export class ApprovalWorkflowWriteService {
  private readonly logger = new Logger(ApprovalWorkflowWriteService.name);

  async createApprovalWorkflow(
    tenantConnection: DataSource,
    createData: CreateApprovalWorkflowDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const approvalWorkflowRepository = queryRunner.manager.getRepository(
        ApprovalWorkflowEntity,
      );
      const approvalWorkflowConditionRepository =
        queryRunner.manager.getRepository(ApprovalWorkflowConditionEntity);

      const approvalLevelRepository = queryRunner.manager.getRepository(
        ApprovalWorkflowLevelsEntity,
      );

      const { rule_conditions, approval_levels, ...restCreateData } =
        createData;

      if (
        restCreateData.trigger_filter === TriggerFilterType.ALL_CASES &&
        rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Cannot provide rule conditions when trigger filter is ALL_CASES',
        );
      }

      const approvalResult = await approvalWorkflowRepository.insert({
        ...restCreateData,
        created: { id: user.id },
      });

      const approvalId = approvalResult.identifiers[0].id;

      if (approval_levels && approval_levels.length > 0) {
        const approvalLevelEntities = approval_levels.map((level) => ({
          ...level,
          approval_workflow_id: approvalId,
        }));

        await approvalLevelRepository.insert(approvalLevelEntities);
      }

      if (rule_conditions && rule_conditions.length > 0) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          approval_workflow_id: approvalId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await approvalWorkflowConditionRepository.insert(ruleConditionEntities);
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Approval Workflow created',
        data: { id: approvalId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new Approval Workflow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Approval Workflow with this name already exists'
          : 'Approval Workflow with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create new Approval Workflow',
          );
    } finally {
      await queryRunner.release();
    }
  }

  async updateApprovalWorkflow(
    tenantConnection: DataSource,
    approvalWorkflowId: Uuid,
    updateData: UpdateApprovalWorkflowDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const approvalWorkflowRepository = queryRunner.manager.getRepository(
        ApprovalWorkflowEntity,
      );
      const approvalWorkflowConditionRepository =
        queryRunner.manager.getRepository(ApprovalWorkflowConditionEntity);

      const approvalLevelRepository = queryRunner.manager.getRepository(
        ApprovalWorkflowLevelsEntity,
      );

      const { approval_levels, rule_conditions, ...restUpdateData } =
        updateData;

      if (
        restUpdateData.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        !rule_conditions?.length
      ) {
        throw new BadRequestException(
          'Please provide rule conditions when trigger filter is FILTER CRITERIA',
        );
      }

      await approvalWorkflowRepository.update(approvalWorkflowId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (approval_levels && approval_levels.length > 0) {
        const existingLevels = await approvalLevelRepository.find({
          where: { approval_workflow_id: approvalWorkflowId },
        });

        if (existingLevels.length > 0) {
          const result = await approvalLevelRepository.delete({
            approval_workflow_id: approvalWorkflowId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Approval Workflow Levels do not exist or already deleted',
            );
          }
        }

        const approvalLevelEntities = approval_levels.map((level) => ({
          ...level,
          approval_workflow_id: approvalWorkflowId,
        }));

        await approvalLevelRepository.insert(approvalLevelEntities);
      }

      if (
        updateData.trigger_filter ||
        (rule_conditions && rule_conditions.length > 0)
      ) {
        const existingConditions =
          await approvalWorkflowConditionRepository.find({
            where: { approval_workflow_id: approvalWorkflowId },
          });

        if (existingConditions.length > 0) {
          const result = await approvalWorkflowConditionRepository.delete({
            approval_workflow_id: approvalWorkflowId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Approval Workflow Conditions do not exist or already deleted',
            );
          }
        }

        if (rule_conditions && rule_conditions.length > 0) {
          const ruleConditionEntities = rule_conditions.map((rule) => ({
            ...rule,
            approval_workflow_id: approvalWorkflowId,
            column_name: rule.column_name ?? null,
            column_id: rule.column_id ?? null,
          }));

          await approvalWorkflowConditionRepository.insert(
            ruleConditionEntities,
          );
        }
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Approval Workflow updated',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error updating Approval Workflow', this.logger, error);

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Approval Workflow',
          );
    } finally {
      await queryRunner.release();
    }
  }
}
