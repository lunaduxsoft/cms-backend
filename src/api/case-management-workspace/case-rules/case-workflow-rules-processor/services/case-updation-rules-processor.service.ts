import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import {
  RuleEvaluationMode,
  RuleTriggerType,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { CaseRuleInputResolverService } from 'src/api/rule-evaluator/services/resolvers/case-rule-input-resolver.service';
import { CaseWorkflowUpdateNotificationActionEntity } from '../../case-workflow-update-rule/entities/case-workflow-update-notification-action.entity';
import { CaseWorkflowUpdateRuleEntity } from '../../case-workflow-update-rule/entities/case-workflow-update-rule.entity';
import { CaseNotificationActionService } from 'src/api/case-management-workspace/case-notification-action/services/case-notification-action.service';

@Injectable()
export class CaseUpdationRulesProcessorService {
  private readonly logger = new Logger(CaseUpdationRulesProcessorService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly notificationActionService: CaseNotificationActionService,
    private readonly ruleInputResolverService: CaseRuleInputResolverService,
  ) {}

  async processCaseUpdation(tenantConnection: DataSource, caseId: Uuid) {
    try {
      const activeCaseUpdateRules =
        await this.fetchActiveCaseUpdateRules(tenantConnection);

      const caseDetails = await this.fetchCaseDetails(tenantConnection, caseId);

      const matchedTriggerRules = await this.filterRuleTriggerConditions(
        activeCaseUpdateRules,
        caseDetails,
      );

      const matchedCriteriaRules = await this.filterMatchingRuleConditions(
        matchedTriggerRules,
        caseDetails,
      );

      // this.logger.debug(
      //   'matchedCriteriaRules :',
      //   JSON.stringify(matchedCriteriaRules, null, 2),
      // );

      const notificationActions = await this.fetchNotificationActions(
        tenantConnection,
        matchedCriteriaRules.map((r) => r.id),
      );

      await this.notificationActionService.execute(
        tenantConnection,
        caseId,
        caseDetails,
        notificationActions,
      );
    } catch (error) {
      logError('Error processing case updation', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to process case updation');
    }
  }

  private async fetchActiveCaseUpdateRules(
    tenantConnection: DataSource,
  ): Promise<CaseWorkflowUpdateRuleEntity[]> {
    const caseWorkflowUpdateRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowUpdateRuleEntity,
      );

    return await caseWorkflowUpdateRuleRepository
      .createQueryBuilder('caseWorkflowUpdateRule')
      .leftJoinAndSelect(
        'caseWorkflowUpdateRule.case_workflow_update_trigger_condition',
        'case_workflow_update_trigger_condition',
      )
      .leftJoinAndSelect(
        'caseWorkflowUpdateRule.case_workflow_update_condition',
        'case_workflow_update_condition',
      )
      .select([
        'caseWorkflowUpdateRule.id',
        'caseWorkflowUpdateRule.rule_trigger',
        'caseWorkflowUpdateRule.trigger_filter',
        'case_workflow_update_trigger_condition.rule_type',
        'case_workflow_update_trigger_condition.logical_operator',
        'case_workflow_update_trigger_condition.column_name',
        'case_workflow_update_trigger_condition.operator',
        'case_workflow_update_trigger_condition.values',
        'case_workflow_update_condition.sequence_order',
        'case_workflow_update_condition.rule_type',
        'case_workflow_update_condition.logical_operator',
        'case_workflow_update_condition.column_name',
        'case_workflow_update_condition.column_id',
        'case_workflow_update_condition.operator',
        'case_workflow_update_condition.values',
      ])
      .where('caseWorkflowUpdateRule.is_active = true')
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
      .leftJoinAndSelect(
        'case.incident_categorization',
        'incident_categorization',
      )
      .leftJoinAndSelect('case.case_status', 'case_status')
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
      .leftJoinAndSelect('case.form_submission', 'form_submission')
      .leftJoinAndSelect(
        'form_submission.form_field_submission',
        'form_field_submission',
      )
      .select([
        'case.case_id',
        'case.reference_id',
        'case.product_type_id',
        'case.incident_categorization_id',
        'case.case_status_id',
        'case.is_active',
        'product_type.name',
        'incident_categorization.name',
        'case_assignment.id',
        'case_assignment.assigned_group_id',
        'assigned_user.first_name',
        'assigned_user.middle_name',
        'assigned_user.last_name',
        'assigned_group.name',
        'entity_hierarchy_mapping.level_hierarchy_id',
        'entity_hierarchy_mapping.entity_id',
        'level_hierarchy.name',
        'entity.name',
        'form_submission.id',
        'form_submission.module_type',
        'form_field_submission.form_field_id',
        'form_field_submission.rawValue',
      ])
      .where('case.id = :id', { id: caseId })
      .getOne();
  }

  private async filterMatchingRuleConditions(
    matchedTriggerConditionRules: CaseWorkflowUpdateRuleEntity[],
    caseData: CaseEntity,
  ): Promise<CaseWorkflowUpdateRuleEntity[]> {
    const allCasesRules = matchedTriggerConditionRules.filter(
      (rule) => rule.trigger_filter === TriggerFilterType.ALL_CASES,
    );

    const filterCriteriaRules = matchedTriggerConditionRules.filter(
      (rule) =>
        rule.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        rule.case_workflow_update_condition?.length > 0,
    );

    const allConditions = filterCriteriaRules.flatMap(
      (r) => r.case_workflow_update_condition,
    );

    const input = await this.ruleInputResolverService.resolveCaseInput(
      allConditions,
      caseData,
    );

    const conditionAccessKey = 'case_workflow_update_condition';

    const matchedConditionalRules =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        input,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    return [...allCasesRules, ...matchedConditionalRules];
  }

  private async filterRuleTriggerConditions(
    activeCaseUpdationRules: CaseWorkflowUpdateRuleEntity[],
    caseData: CaseEntity,
  ): Promise<CaseWorkflowUpdateRuleEntity[]> {
    const assignedUserRules = activeCaseUpdationRules.filter(
      (rule) => rule.rule_trigger === RuleTriggerType.ASSIGNED_USER,
    );

    const filterCriteriaRules = activeCaseUpdationRules.filter(
      (rule) =>
        rule.rule_trigger === RuleTriggerType.TRIGGER_CONDITION &&
        rule.case_workflow_update_trigger_condition?.length > 0,
    );

    const allTriggerConditions = filterCriteriaRules.flatMap(
      (r) => r.case_workflow_update_trigger_condition,
    );

    const input = await this.ruleInputResolverService.resolveCaseInput(
      allTriggerConditions,
      caseData,
    );

    const conditionAccessKey = 'case_workflow_update_trigger_condition';

    const matchedTriggerConditionRules =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        input,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    return [...assignedUserRules, ...matchedTriggerConditionRules];
  }

  private async fetchNotificationActions(
    tenantConnection: DataSource,
    ruleIds: Uuid[],
  ): Promise<CaseWorkflowUpdateNotificationActionEntity[]> {
    if (!ruleIds?.length) {
      return [];
    }
    const caseWorkflowUpdateRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowUpdateRuleEntity,
      );
    const caseUpdateRuleActions = await caseWorkflowUpdateRuleRepository
      .createQueryBuilder('caseWorkflowUpdateRule')
      .leftJoinAndSelect(
        'caseWorkflowUpdateRule.case_workflow_update_notification_action',
        'case_workflow_update_notification_action',
      )
      .select([
        'caseWorkflowUpdateRule.id',
        'case_workflow_update_notification_action.notification_action_type',
        'case_workflow_update_notification_action.notify_assigned_user',
        'case_workflow_update_notification_action.notify_department_head',
        'case_workflow_update_notification_action.user_ids',
        'case_workflow_update_notification_action.custom_email',
        'case_workflow_update_notification_action.subject',
        'case_workflow_update_notification_action.body',
      ])
      .where('caseWorkflowUpdateRule.id IN (:...ruleIds)', { ruleIds })
      .getMany();

    return caseUpdateRuleActions
      .flatMap((rule) => rule.case_workflow_update_notification_action ?? [])
      .filter((action) => !!action);
  }
}
