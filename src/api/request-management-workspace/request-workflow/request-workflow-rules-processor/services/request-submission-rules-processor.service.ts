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
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { RequestNotificationActionService } from 'src/api/request-management-workspace/request-notification-action/services/request-notification-action.service';
import { RequestRuleInputResolverService } from 'src/api/rule-evaluator/services/resolvers/request-rule-input-resolver.service';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { RequestWorkflowSubmissionRuleEntity } from '../../request-workflow-submission-rule/entities/request-workflow-submission-rule.entity';

@Injectable()
export class RequestSubmissionRulesProcessorService {
  private readonly logger = new Logger(
    RequestSubmissionRulesProcessorService.name,
  );

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly requestNotificationActionService: RequestNotificationActionService,
    private readonly ruleEvaluatorService: RuleEvaluatorService,
    private readonly requestRuleEvaluatorService: RequestRuleInputResolverService,
  ) {}

  async processRequestSubmission(
    tenantConnection: DataSource,
    requestId: Uuid,
  ) {
    try {
      const activeRequestSubmissionRules =
        await this.fetchActiveRequestSubmissionRules(tenantConnection);

      const requestDetails = await this.fetchRequestDetails(
        tenantConnection,
        requestId,
      );

      const matchedCriteriaRules = await this.filterMatchingRuleConditions(
        activeRequestSubmissionRules,
        requestDetails,
      );

      const notificationActions = await this.fetchNotificationActions(
        tenantConnection,
        matchedCriteriaRules.map((rule) => rule.id),
      );

      await this.requestNotificationActionService.execute(
        tenantConnection,
        requestId,
        requestDetails,
        notificationActions,
      );
    } catch (error) {
      logError('Error processing request submission rule', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to process request submission rule',
          );
    }
  }

  private async fetchActiveRequestSubmissionRules(
    tenantConnection: DataSource,
  ): Promise<RequestWorkflowSubmissionRuleEntity[]> {
    const requestWorkflowSubmissioRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        RequestWorkflowSubmissionRuleEntity,
      );

    return await requestWorkflowSubmissioRuleRepository
      .createQueryBuilder('requestWorkflowSubmissionRule')
      .leftJoinAndSelect(
        'requestWorkflowSubmissionRule.request_workflow_submission_condition',
        'request_workflow_submission_condition',
      )
      .select([
        'requestWorkflowSubmissionRule.id',
        'requestWorkflowSubmissionRule.trigger_filter',
        'request_workflow_submission_condition.sequence_order',
        'request_workflow_submission_condition.logical_operator',
        'request_workflow_submission_condition.column_name',
        'request_workflow_submission_condition.column_id',
        'request_workflow_submission_condition.operator',
        'request_workflow_submission_condition.values',
      ])
      .where('requestWorkflowSubmissionRule.is_active = true')
      .getMany();
  }

  private async fetchRequestDetails(
    tenantConnection: DataSource,
    requestId: Uuid,
  ): Promise<RequestEntity> {
    const requestRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      RequestEntity,
    );
    return await requestRepository
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.form_type', 'form_type')
      .leftJoinAndSelect('request.created', 'created')
      .leftJoinAndSelect(
        'request.request_assignment',
        'request_assignment',
        'request_assignment.is_active = :isActive',
        { isActive: true },
      )
      .leftJoinAndSelect('request_assignment.assigned_user', 'assigned_user')
      .leftJoinAndSelect('request.form_submission', 'form_submission')
      .leftJoinAndSelect(
        'form_submission.form_field_submission',
        'form_field_submission',
      )
      .select([
        'request.request_id',
        'request.reference_id',
        'request.form_type_id',
        'form_type.name',
        'created.first_name',
        'created.middle_name',
        'created.last_name',
        'request_assignment.id',
        'assigned_user.first_name',
        'assigned_user.middle_name',
        'assigned_user.last_name',
        'form_submission.id',
        'form_submission.module_type',
        'form_field_submission.form_field_id',
        'form_field_submission.rawValue',
      ])
      .where('request.id = :id', { id: requestId })
      .getOne();
  }

  private async fetchNotificationActions(
    tenantConnection: DataSource,
    ruleIds: Uuid[],
  ): Promise<any[]> {
    if (!ruleIds?.length) {
      return [];
    }

    const requestWorkflowSubmissionRuleRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        RequestWorkflowSubmissionRuleEntity,
      );
    const requestCreationRuleActions =
      await requestWorkflowSubmissionRuleRepository
        .createQueryBuilder('requestWorkflowSubmissionRule')
        .leftJoinAndSelect(
          'requestWorkflowSubmissionRule.request_workflow_submission_notification_action',
          'request_workflow_submission_notification_action',
        )
        .select([
          'requestWorkflowSubmissionRule.id',
          'request_workflow_submission_notification_action.notification_action_type',
          'request_workflow_submission_notification_action.notify_assigned_user',
          'request_workflow_submission_notification_action.user_ids',
          'request_workflow_submission_notification_action.custom_email',
          'request_workflow_submission_notification_action.subject',
          'request_workflow_submission_notification_action.body',
        ])
        .where('requestWorkflowSubmissionRule.id IN (:...ruleIds)', { ruleIds })
        .getMany();

    return requestCreationRuleActions
      .flatMap(
        (rule) => rule.request_workflow_submission_notification_action ?? [],
      )
      .filter((action) => !!action);
  }

  private async filterMatchingRuleConditions(
    matchedTriggerConditionRules: RequestWorkflowSubmissionRuleEntity[],
    requestData: RequestEntity,
  ): Promise<RequestWorkflowSubmissionRuleEntity[]> {
    const allRequestsRules = matchedTriggerConditionRules.filter(
      (rule) => rule.trigger_filter === TriggerFilterType.ALL_CASES,
    );

    const filterCriteriaRules = matchedTriggerConditionRules.filter(
      (rule) =>
        rule.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        rule.request_workflow_submission_condition?.length > 0,
    );

    const allConditions = filterCriteriaRules.flatMap(
      (r) => r.request_workflow_submission_condition,
    );

    const input = await this.requestRuleEvaluatorService.resolveRequestInput(
      allConditions,
      requestData,
    );

    const conditionAccessKey = 'request_workflow_submission_condition';

    const matchedConditionalRules =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        input,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    return [...allRequestsRules, ...matchedConditionalRules];
  }
}
