import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { transformCaseInput } from 'src/utils/helper-functions/transform-case-data.util';
import {
  RuleEvaluationMode,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateCaseDto } from 'src/api/case-management/case/dto/create-case.dto';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseWorkflowCreationRuleEntity } from '../../case-workflow-creation-rule/entities/case-workflow-creation-rule.entity';
import { CaseNotificationActionService } from 'src/api/case-management-workspace/case-notification-action/services/case-notification-action.service';

@Injectable()
export class CaseCreationRulesProcessorService {
  private readonly logger = new Logger(CaseCreationRulesProcessorService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly notificationActionService: CaseNotificationActionService,
  ) {}

  async processCaseCreation(
    tenantConnection: DataSource,
    caseId: Uuid,
    createCaseData: CreateCaseDto,
  ) {
    try {
      const activeCaseCreationRules =
        await this.fetchActiveCaseUpdateRules(tenantConnection);

      const caseDetails = await this.fetchCaseDetails(tenantConnection, caseId);

      const matchedRules = await this.filterMatchingRules(
        activeCaseCreationRules,
        createCaseData,
      );

      const notificationActions = await this.fetchNotificationActions(
        tenantConnection,
        matchedRules.map((rule) => rule.id),
      );

      await this.notificationActionService.execute(
        tenantConnection,
        caseId,
        caseDetails,
        notificationActions,
      );
    } catch (error) {
      logError('Error processing case creation', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to process case creation');
    }
  }

  private async fetchActiveCaseUpdateRules(
    tenantConnection: DataSource,
  ): Promise<CaseWorkflowCreationRuleEntity[]> {
    const caseWorkflowCreationRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowCreationRuleEntity,
      );

    return await caseWorkflowCreationRuleRepository
      .createQueryBuilder('caseWorkflowCreationRule')
      .leftJoinAndSelect(
        'caseWorkflowCreationRule.case_workflow_creation_condition',
        'case_workflow_creation_condition',
      )
      .select([
        'caseWorkflowCreationRule.id',
        'caseWorkflowCreationRule.trigger_filter',
        'case_workflow_creation_condition.sequence_order',
        'case_workflow_creation_condition.logical_operator',
        'case_workflow_creation_condition.column_name',
        'case_workflow_creation_condition.column_id',
        'case_workflow_creation_condition.operator',
        'case_workflow_creation_condition.values',
      ])
      .where('caseWorkflowCreationRule.is_active = true')
      .getMany();
  }

  private async fetchCaseDetails(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CaseEntity> {
    const caseRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      CaseEntity,
    );
    return await caseRepository
      .createQueryBuilder('case')
      .leftJoinAndSelect('case.product_type', 'product_type')
      .leftJoinAndSelect('case.case_status', 'case_status')
      .leftJoinAndSelect(
        'case.incident_categorization',
        'incident_categorization',
      )
      .leftJoinAndSelect('case.created', 'created')
      .leftJoinAndSelect(
        'case.case_assignment',
        'case_assignment',
        'case_assignment.is_active = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('case_assignment.assigned_user', 'assigned_user')
      .leftJoinAndSelect('case_assignment.assigned_group', 'assigned_group')
      .leftJoinAndSelect(
        'case.entity_hierarchy_mapping',
        'entity_hierarchy_mapping',
      )
      .leftJoinAndSelect(
        'entity_hierarchy_mapping.level_hierarchy',
        'level_hierarchy',
      )
      .leftJoinAndSelect('entity_hierarchy_mapping.entity', 'entity')
      .where('case.id = :id', { id: caseId })
      .select([
        'case.case_id',
        'case.reference_id',
        'case.is_active',
        'case.created_at',
        'product_type.name',
        'case_assignment.id',
        'assigned_user.first_name',
        'assigned_user.middle_name',
        'assigned_user.last_name',
        'assigned_group.name',
        'entity_hierarchy_mapping.id',
        'level_hierarchy.name',
        'entity.name',
        'created.first_name',
        'created.middle_name',
        'created.last_name',
        'case_status.name',
        'incident_categorization.name',
      ])
      .getOne();
  }

  private async filterMatchingRules(
    activeCaseCreationRules: CaseWorkflowCreationRuleEntity[],
    createCaseData: CreateCaseDto,
  ): Promise<CaseWorkflowCreationRuleEntity[]> {
    const allCasesRules = activeCaseCreationRules.filter(
      (rule) => rule.trigger_filter === TriggerFilterType.ALL_CASES,
    );
    const filterCriteriaRules = activeCaseCreationRules.filter(
      (rule) =>
        rule.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        rule.case_workflow_creation_condition?.length > 0,
    );

    const conditionAccessKey = 'case_workflow_creation_condition';

    const transformedCaseInput = transformCaseInput(createCaseData);

    const matchedConditionalRules =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        transformedCaseInput,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    return [...allCasesRules, ...matchedConditionalRules];
  }

  private async fetchNotificationActions(
    tenantConnection: DataSource,
    ruleIds: Uuid[],
  ): Promise<any[]> {
    if (!ruleIds?.length) {
      return [];
    }

    const caseWorkflowCreationRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowCreationRuleEntity,
      );
    const caseCreationRuleActions = await caseWorkflowCreationRuleRepository
      .createQueryBuilder('caseWorkflowCreationRule')
      .leftJoinAndSelect(
        'caseWorkflowCreationRule.case_workflow_creation_notification_action',
        'case_workflow_creation_notification_action',
      )
      .select([
        'caseWorkflowCreationRule.id',
        'case_workflow_creation_notification_action.notification_action_type',
        'case_workflow_creation_notification_action.notify_assigned_user',
        'case_workflow_creation_notification_action.notify_department_head',
        'case_workflow_creation_notification_action.user_ids',
        'case_workflow_creation_notification_action.custom_email',
        'case_workflow_creation_notification_action.subject',
        'case_workflow_creation_notification_action.body',
      ])
      .where('caseWorkflowCreationRule.id IN (:...ruleIds)', { ruleIds })
      .getMany();

    return caseCreationRuleActions
      .flatMap((rule) => rule.case_workflow_creation_notification_action ?? [])
      .filter((action) => !!action);
  }
}
