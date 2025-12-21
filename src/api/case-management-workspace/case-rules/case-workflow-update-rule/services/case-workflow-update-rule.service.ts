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
import {
  RuleTriggerType,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
import {
  CaseWorkflowActionType,
  CaseWorkflowPlaceholder,
} from 'src/constants/enums/case-management/case-workflow.enums';
import { CaseWorkflowUpdateRuleListDto } from '../dto/case-workflow-update-rule-list.dto';
import { CaseWorkflowUpdateRuleDto } from '../dto/case-workflow-update-rule.dto';
import { CreateCaseWorkflowUpdateRuleDto } from '../dto/create-case-workflow-update-rule.dto';
import { UpdateCaseWorkflowUpdateRuleDto } from '../dto/update-case-workflow-update-rule.dto';
import { CaseWorkflowUpdateActionEntity } from '../entities/case-workflow-update-action.entity';
import { CaseWorkflowUpdateConditionEntity } from '../entities/case-workflow-update-condition.entity';
import { CaseWorkflowUpdateNotificationActionEntity } from '../entities/case-workflow-update-notification-action.entity';
import { CaseWorkflowUpdateRuleEntity } from '../entities/case-workflow-update-rule.entity';
import { CaseWorkflowUpdateTriggerConditionEntity } from '../entities/case-workflow-update-trigger-condition.entity';

@Injectable()
export class CaseWorkflowUpdateRuleService {
  private readonly logger = new Logger(CaseWorkflowUpdateRuleService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseWorkflowUpdateRuleListDto>> {
    try {
      const caseWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowUpdateRuleEntity,
        );

      const query = caseWorkflowUpdateRepository
        .createQueryBuilder('caseWorkflowUpdateRule')
        .select([
          'caseWorkflowUpdateRule.id',
          'caseWorkflowUpdateRule.name',
          'caseWorkflowUpdateRule.description',
          'caseWorkflowUpdateRule.is_active',
          'caseWorkflowUpdateRule.sequence_order',
          'caseWorkflowUpdateRule.created_at',
        ])
        .orderBy('caseWorkflowUpdateRule.is_active', 'DESC')
        .addOrderBy('caseWorkflowUpdateRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('caseWorkflowUpdateRule.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseWorkflowUpdateRuleEntity>(
          query,
          queryParam,
          'caseWorkflowUpdateRule',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(CaseWorkflowUpdateRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Case WorkFlow Update Rules', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Case WorkFlow Update Rules',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          CaseWorkflowUpdateRuleEntity,
        );

      const caseWorkflowUpdateRule = await caseWorkflowUpdateRepository
        .createQueryBuilder('caseWorkflowUpdateRule')
        .leftJoinAndSelect(
          'caseWorkflowUpdateRule.case_workflow_update_trigger_condition',
          'case_workflow_update_trigger_condition',
        )
        .leftJoinAndSelect(
          'caseWorkflowUpdateRule.case_workflow_update_condition',
          'case_workflow_update_condition',
        )
        .leftJoinAndSelect(
          'caseWorkflowUpdateRule.case_workflow_update_notification_action',
          'case_workflow_update_notification_action',
        )
        .leftJoinAndSelect('caseWorkflowUpdateRule.created', 'created')
        .leftJoinAndSelect('caseWorkflowUpdateRule.updated', 'updated')
        .where('caseWorkflowUpdateRule.id = :id', { id })
        .select([
          'caseWorkflowUpdateRule',
          'case_workflow_update_condition',
          'case_workflow_update_notification_action',
          'case_workflow_update_trigger_condition',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!caseWorkflowUpdateRule)
        throw new NotFoundException('Case WorkFlow Update Rule does not exist');
      return {
        data: plainToInstance(
          CaseWorkflowUpdateRuleDto,
          caseWorkflowUpdateRule,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error retrieving Case WorkFlow Update Rule ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Case WorkFlow Update Rule',
          );
    }
  }

  async getCaseWorkflowPlaceholders(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(CaseWorkflowPlaceholder),
      };
    } catch (error) {
      logError(
        'Error retrieving Case Workflow Placeholders',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Case Workflow Placeholders',
      );
    }
  }
}
