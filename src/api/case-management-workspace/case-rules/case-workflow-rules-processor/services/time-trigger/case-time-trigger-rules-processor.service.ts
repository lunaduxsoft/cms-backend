import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { RuleEvaluationMode } from 'src/constants/enums/rule-conditions.enums';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { CaseRuleInputResolverService } from 'src/api/rule-evaluator/services/resolvers/case-rule-input-resolver.service';
import { addDays, subDays, startOfDay, endOfDay } from 'date-fns';
import { CaseSubStatusTatTrackerEntity } from 'src/api/case-management/case-tat/entities/case-sub-status-tat-tracker.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import {
  TatStatus,
  TatType,
} from 'src/constants/enums/case-management/tat.enums';
import { getUtcToday } from 'src/utils/helper-functions/get-today-date.util';
import pLimit from 'p-limit';
import { CaseWorkflowUserTatEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-tat.entity';
import { CaseWorkflowTimeTriggerNotificationActionEntity } from '../../../case-workflow-time-trigger-rule/entities/case-workflow-time-trigger-notification-action.entity';
import { CaseWorkflowTimeTriggerRuleEntity } from '../../../case-workflow-time-trigger-rule/entities/case-workflow-time-trigger-rule.entity';
import { CaseNotificationActionService } from 'src/api/case-management-workspace/case-notification-action/services/case-notification-action.service';

@Injectable()
export class CaseTimeTriggerRulesProcessorService {
  private readonly logger = new Logger(
    CaseTimeTriggerRulesProcessorService.name,
  );

  constructor(
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly notificationActionService: CaseNotificationActionService,
    private readonly ruleInputResolverService: CaseRuleInputResolverService,
  ) {}

  async processCaseTimeTriggerRules(tenantConnection: DataSource) {
    try {
      const limit = pLimit(10);
      const timeTriggerRules =
        await this.fetchActiveCaseTimeTriggerRules(tenantConnection);

      await Promise.all(
        timeTriggerRules.map(async (rule) =>
          limit(async () => {
            const matchedTats = await this.evaluateTat(tenantConnection, rule);
            // this.logger.debug(
            //   `${rule.name} matched ${matchedTats.length} TATs`,
            // );

            await Promise.all(
              matchedTats.map(async ({ caseId }) =>
                limit(async () => {
                  const caseData = await this.fetchCaseDetails(
                    tenantConnection,
                    caseId,
                  );

                  // this.logger.debug(
                  //   'caseData :',
                  //   JSON.stringify(caseData, null, 2),
                  // );

                  // this.logger.debug(
                  //   `${rule.name}`,
                  //   JSON.stringify(rule, null, 2),
                  // );

                  const triggerMatched =
                    await this.filterMatchingRuleConditions(rule, caseData);
                  // this.logger.debug('triggerMatched :', triggerMatched);

                  if (!triggerMatched) return;

                  const actions = await this.fetchNotificationActions(
                    tenantConnection,
                    rule.id,
                  );

                  await this.notificationActionService.execute(
                    tenantConnection,
                    caseId,
                    caseData,
                    actions,
                  );
                }),
              ),
            );
          }),
        ),
      );
    } catch (error) {
      logError(`Failed evaluating time trigger rules`, this.logger, error);
    }
  }

  async evaluateTat(
    tenantConnection: DataSource,
    rule: CaseWorkflowTimeTriggerRuleEntity,
  ): Promise<{ caseId: Uuid }[]> {
    const today = getUtcToday();
    const offset = rule.tat_offset_days;
    const direction = rule.tat_offset_direction;

    let compareDate: Date;

    if (direction === 'BEFORE') {
      compareDate = subDays(today, offset); // need to handle tz
    } else if (direction === 'AFTER') {
      compareDate = addDays(today, offset);
    } else {
      throw new BadRequestException(`Unknown direction: ${direction}`);
    }

    if (rule.tat_type === TatType.USER_TAT) {
      const caseUserTatRepository = tenantConnection.getRepository(
        CaseWorkflowUserTatEntity,
      );

      const matchedUserLevelTat = await caseUserTatRepository
        .createQueryBuilder('userLevelTat')
        .leftJoinAndSelect('userLevelTat.case_user_level', 'case_user_level')
        .select(['userLevelTat.id', 'case_user_level.case_id'])
        .where('userLevelTat.tat_due_date BETWEEN :start AND :end', {
          start: startOfDay(compareDate),
          end: endOfDay(compareDate),
        })
        .andWhere('userLevelTat.tat_status = :tatStatus', {
          tatStatus: TatStatus.PENDING,
        })
        .getMany();

      return matchedUserLevelTat.map((row) => ({
        caseId: row.case_user_level.case_id,
      }));
    } else if (rule.tat_type === TatType.SUB_STATUS_TAT) {
      const subStatusTatTrackerRepository = tenantConnection.getRepository(
        CaseSubStatusTatTrackerEntity,
      );

      const matchedSubStatusTat = await subStatusTatTrackerRepository
        .createQueryBuilder('subStatusTatTracker')
        .select(['subStatusTatTracker.id', 'subStatusTatTracker.case_id'])
        .where('subStatusTatTracker.tat_due_date BETWEEN :start AND :end', {
          start: startOfDay(compareDate),
          end: endOfDay(compareDate),
        })
        .andWhere('subStatusTatTracker.tat_status = :tatStatus', {
          tatStatus: TatStatus.PENDING,
        })
        .getMany();

      return matchedSubStatusTat.map((row) => ({
        caseId: row.case_id,
      }));
    } else {
      throw new BadRequestException(`Unsupported TAT type: ${rule.tat_type}`);
    }
  }

  private async fetchActiveCaseTimeTriggerRules(
    tenantConnection: DataSource,
  ): Promise<CaseWorkflowTimeTriggerRuleEntity[]> {
    const caseWorkflowTimeTriggerRuleRepository =
      tenantConnection.getRepository(CaseWorkflowTimeTriggerRuleEntity);

    return await caseWorkflowTimeTriggerRuleRepository
      .createQueryBuilder('caseWorkflowTimeTriggerRule')
      .leftJoinAndSelect(
        'caseWorkflowTimeTriggerRule.case_workflow_time_trigger_condition',
        'case_workflow_time_trigger_condition',
      )
      .select([
        'caseWorkflowTimeTriggerRule.id',
        'caseWorkflowTimeTriggerRule.name',
        'caseWorkflowTimeTriggerRule.tat_type',
        'caseWorkflowTimeTriggerRule.tat_offset_direction',
        'caseWorkflowTimeTriggerRule.tat_offset_days',
        'case_workflow_time_trigger_condition.rule_type',
        'case_workflow_time_trigger_condition.logical_operator',
        'case_workflow_time_trigger_condition.column_name',
        'case_workflow_time_trigger_condition.operator',
        'case_workflow_time_trigger_condition.values',
        'case_workflow_time_trigger_condition.sequence_order',
        'case_workflow_time_trigger_condition.rule_type',
      ])
      .where('caseWorkflowTimeTriggerRule.is_active = true')
      .getMany();
  }

  private async filterMatchingRuleConditions(
    timeTriggerRule: CaseWorkflowTimeTriggerRuleEntity,
    caseData: CaseEntity,
  ): Promise<boolean> {
    const input = await this.ruleInputResolverService.resolveCaseInput(
      timeTriggerRule.case_workflow_time_trigger_condition,
      caseData,
    );

    const conditionAccessKey = 'case_workflow_time_trigger_condition';

    const matchedConditionalRule =
      await this.ruleEvaluatorService.evaluateRules(
        timeTriggerRule,
        input,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    return (
      Array.isArray(matchedConditionalRule) && matchedConditionalRule.length > 0
    );
  }

  private async fetchCaseDetails(
    tenantConnection: DataSource,
    caseId: Uuid,
  ): Promise<CaseEntity> {
    const caseRepository = tenantConnection.getRepository(CaseEntity);
    return await caseRepository
      .createQueryBuilder('case')
      .leftJoinAndSelect('case.product_type', 'product_type')
      .leftJoinAndSelect(
        'case.incident_categorization',
        'incident_categorization',
      )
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
        'case.case_sub_status_id',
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

  private async fetchNotificationActions(
    tenantConnection: DataSource,
    ruleId: Uuid,
  ): Promise<CaseWorkflowTimeTriggerNotificationActionEntity[]> {
    const caseWorkflowTimeTriggerRuleRepository =
      tenantConnection.getRepository(CaseWorkflowTimeTriggerRuleEntity);

    const caseUpdateRuleActions = await caseWorkflowTimeTriggerRuleRepository
      .createQueryBuilder('caseWorkflowTimeTriggerRule')
      .leftJoinAndSelect(
        'caseWorkflowTimeTriggerRule.case_workflow_time_trigger_notification_action',
        'case_workflow_time_trigger_notification_action',
      )
      .select([
        'caseWorkflowTimeTriggerRule.id',
        'case_workflow_time_trigger_notification_action.notification_action_type',
        'case_workflow_time_trigger_notification_action.notify_assigned_user',
        'case_workflow_time_trigger_notification_action.notify_department_head',
        'case_workflow_time_trigger_notification_action.user_ids',
        'case_workflow_time_trigger_notification_action.custom_email',
        'case_workflow_time_trigger_notification_action.subject',
        'case_workflow_time_trigger_notification_action.body',
      ])
      .where('caseWorkflowTimeTriggerRule.id = :ruleId', { ruleId })
      .getOne();

    return (
      caseUpdateRuleActions?.case_workflow_time_trigger_notification_action ??
      []
    );
  }
}
