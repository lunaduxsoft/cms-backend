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
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CreateCaseWorkflowTimeTriggerRuleDto } from './dto/create-case-workflow-time-trigger-rule.dto';
import { CaseWorkflowTimeTriggerRuleEntity } from './entities/case-workflow-time-trigger-rule.entity';
import { CaseWorkflowTimeTriggerConditionEntity } from './entities/case-workflow-time-trigger-condition.entity';
import { CaseWorkflowTimeTriggerRuleListDto } from './dto/case-workflow-time-trigger-rule-list.dto';
import { CaseWorkflowTimeTriggerRuleDto } from './dto/case-workflow-time-trigger-rule.dto';
import { UpdateCaseWorkflowTimeTriggerRuleDto } from './dto/update-case-workflow-time-trigger-rule.dto';
import { CaseWorkflowTimeTriggerNotificationActionEntity } from './entities/case-workflow-time-trigger-notification-action.entity';
import { CaseWorkflowTimeTriggerActionEntity } from './entities/case-workflow-time-trigger-action.entity';
import { CaseWorkflowActionType } from 'src/constants/enums/case-management/case-workflow.enums';

@Injectable()
export class CaseWorkflowTimeTriggerRuleService {
  private readonly logger = new Logger(CaseWorkflowTimeTriggerRuleService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createCaseTimeTriggerRule(
    tenantConnection: DataSource,
    createData: CreateCaseWorkflowTimeTriggerRuleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const caseWorkflowTimeTriggerRepository =
        queryRunner.manager.getRepository(CaseWorkflowTimeTriggerRuleEntity);

      const caseWorkflowTimeTriggerConditionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowTimeTriggerConditionEntity,
        );

      const caseWorkflowTimeTriggerActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowTimeTriggerActionEntity);

      const caseWorkflowTimeTriggerNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowTimeTriggerNotificationActionEntity,
        );

      const { rule_conditions, rule_actions, ...restCreateData } = createData;
      const caseWorkflowTimeTriggerResult =
        await caseWorkflowTimeTriggerRepository.insert({
          ...restCreateData,
          created: { id: user.id },
        });

      const caseWorkflowTimeTriggerId =
        caseWorkflowTimeTriggerResult.identifiers[0].id;

      if (rule_conditions && rule_conditions.length > 0) {
        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await caseWorkflowTimeTriggerConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions && rule_actions.length > 0) {
        const caseWorkflowTimeTriggerActionResult =
          await caseWorkflowTimeTriggerActionRepository.insert({
            case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
          case_workflow_time_trigger_action_id:
            caseWorkflowTimeTriggerActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowTimeTriggerNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow TimeTrigger Rule created successfully',
        data: { id: caseWorkflowTimeTriggerId },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'Case WorkFlow TimeTrigger Rule with this name already exists'
          : 'Case WorkFlow TimeTrigger Rule with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw new InternalServerErrorException(
        'Failed to create new Case WorkFlow TimeTrigger Rule',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseWorkflowTimeTriggerRuleListDto>> {
    try {
      const caseWorkflowTimeTriggerRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowTimeTriggerRuleEntity,
        );

      const query = caseWorkflowTimeTriggerRepository
        .createQueryBuilder('caseWorkflowTimeTriggerRule')
        .select([
          'caseWorkflowTimeTriggerRule.id',
          'caseWorkflowTimeTriggerRule.name',
          'caseWorkflowTimeTriggerRule.description',
          'caseWorkflowTimeTriggerRule.is_active',
          'caseWorkflowTimeTriggerRule.sequence_order',
          'caseWorkflowTimeTriggerRule.created_at',
        ])
        .orderBy('caseWorkflowTimeTriggerRule.is_active', 'DESC')
        .addOrderBy('caseWorkflowTimeTriggerRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('caseWorkflowTimeTriggerRule.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseWorkflowTimeTriggerRuleEntity>(
          query,
          queryParam,
          'caseWorkflowTimeTriggerRule',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(CaseWorkflowTimeTriggerRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error(
        'Error fetching Case WorkFlow TimeTrigger Rules',
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Case WorkFlow TimeTrigger Rules',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowTimeTriggerRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowTimeTriggerRuleEntity,
        );

      const caseWorkflowTimeTriggerRule =
        await caseWorkflowTimeTriggerRepository
          .createQueryBuilder('caseWorkflowTimeTriggerRule')
          .leftJoinAndSelect(
            'caseWorkflowTimeTriggerRule.case_workflow_time_trigger_condition',
            'case_workflow_time_trigger_condition',
          )
          .leftJoinAndSelect(
            'caseWorkflowTimeTriggerRule.case_workflow_time_trigger_notification_action',
            'case_workflow_time_trigger_notification_action',
          )
          .leftJoinAndSelect('caseWorkflowTimeTriggerRule.created', 'created')
          .leftJoinAndSelect('caseWorkflowTimeTriggerRule.updated', 'updated')
          .where('caseWorkflowTimeTriggerRule.id = :id', { id })
          .select([
            'caseWorkflowTimeTriggerRule',
            'case_workflow_time_trigger_condition',
            'case_workflow_time_trigger_notification_action',
            'created.first_name',
            'created.middle_name',
            'created.last_name',
            'updated.first_name',
            'updated.middle_name',
            'updated.last_name',
          ])
          .getOne();

      if (!caseWorkflowTimeTriggerRule)
        throw new NotFoundException(
          'Case WorkFlow TimeTrigger Rule does not exist',
        );
      return {
        data: plainToInstance(
          CaseWorkflowTimeTriggerRuleDto,
          caseWorkflowTimeTriggerRule,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error retrieving Case WorkFlow TimeTrigger Rule ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Case WorkFlow TimeTrigger Rule',
          );
    }
  }

  async updateCaseTimeTriggerRule(
    tenantConnection: DataSource,
    caseWorkflowTimeTriggerId: Uuid,
    updateData: UpdateCaseWorkflowTimeTriggerRuleDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const { rule_conditions, rule_actions, ...restTimeTriggerData } =
        updateData;

      const caseWorkflowTimeTriggerRepository =
        queryRunner.manager.getRepository(CaseWorkflowTimeTriggerRuleEntity);

      const caseWorkflowTimeTriggerConditionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowTimeTriggerConditionEntity,
        );

      const caseWorkflowTimeTriggerActionRepository =
        queryRunner.manager.getRepository(CaseWorkflowTimeTriggerActionEntity);

      const caseWorkflowTimeTriggerNotificationActionRepository =
        queryRunner.manager.getRepository(
          CaseWorkflowTimeTriggerNotificationActionEntity,
        );

      await caseWorkflowTimeTriggerRepository.update(
        caseWorkflowTimeTriggerId,
        {
          ...restTimeTriggerData,
          updated: { id: user.id },
        },
      );

      if (rule_conditions && rule_conditions !== undefined) {
        const existingConditions =
          await caseWorkflowTimeTriggerConditionRepository.find({
            where: { case_workflow_time_trigger_id: caseWorkflowTimeTriggerId },
          });

        if (existingConditions.length > 0) {
          const result =
            await caseWorkflowTimeTriggerConditionRepository.delete({
              case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
            });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow TimeTrigger Rule do not exist or already deleted',
            );
          }
        }

        const ruleConditionEntities = rule_conditions.map((rule) => ({
          ...rule,
          case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
          column_name: rule.column_name ?? null,
          column_id: rule.column_id ?? null,
        }));

        await caseWorkflowTimeTriggerConditionRepository.insert(
          ruleConditionEntities,
        );
      }

      if (rule_actions && rule_actions.length > 0) {
        const existingActions =
          await caseWorkflowTimeTriggerActionRepository.find({
            where: { case_workflow_time_trigger_id: caseWorkflowTimeTriggerId },
          });

        if (existingActions.length > 0) {
          const result = await caseWorkflowTimeTriggerActionRepository.delete({
            case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
          });

          if (result.affected === 0) {
            throw new NotFoundException(
              'Case WorkFlow TimeTrigger Rule do not exist or already deleted',
            );
          }
        }

        const caseWorkflowTimeTriggerActionResult =
          await caseWorkflowTimeTriggerActionRepository.insert({
            case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
            action_type: CaseWorkflowActionType.NOTIFICATION,
          });

        const ruleActionEntities = rule_actions.map((ruleAction) => ({
          case_workflow_time_trigger_id: caseWorkflowTimeTriggerId,
          case_workflow_time_trigger_action_id:
            caseWorkflowTimeTriggerActionResult.identifiers[0].id,
          ...ruleAction,
        }));

        await caseWorkflowTimeTriggerNotificationActionRepository.insert(
          ruleActionEntities,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Case WorkFlow TimeTrigger Rule updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Error updating new Case WorkFlow TimeTrigger Rule',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to update Case WorkFlow TimeTrigger Rule',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async reorderCaseWorkflowTimeTriggerRule(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(CaseWorkflowTimeTriggerRuleEntity)
        .createQueryBuilder('caseWorkflowTimeTriggerRule')
        .where('caseWorkflowTimeTriggerRule.id = :id', {
          id: reorderedWorflow.id,
        })
        .select([
          'caseWorkflowTimeTriggerRule.id as id',
          'caseWorkflowTimeTriggerRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Case WorkFlow TimeTrigger Rule with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(CaseWorkflowTimeTriggerRuleEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //TimeTrigger sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(CaseWorkflowTimeTriggerRuleEntity)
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
          .update(CaseWorkflowTimeTriggerRuleEntity)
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
        .update(CaseWorkflowTimeTriggerRuleEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Case WorkFlow TimeTrigger Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error re ordering Case WorkFlow TimeTrigger Rule`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        `Failed to re order Case WorkFlow TimeTrigger Rule :  ${error.message}`,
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
      const caseWorkflowTimeTriggerRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowTimeTriggerRuleEntity,
        );
      const result = await caseWorkflowTimeTriggerRepository.update(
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
