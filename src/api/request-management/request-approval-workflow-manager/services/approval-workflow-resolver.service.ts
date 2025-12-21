import { Injectable, Logger } from '@nestjs/common';
import { RuleEvaluatorService } from 'src/api/rule-evaluator/services/rule-evaluator.service';
import { EntityManager } from 'typeorm';
import { CreateRequestDto } from '../../request/dto/create-request.dto';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import {
  RuleEvaluationMode,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';
import { ApprovalWorkflowEntity } from 'src/api/request-management-workspace/approval-workflow/entities/approval-workflow.entity';

@Injectable()
export class ApprovalWorkflowResolverService {
  private readonly logger = new Logger(ApprovalWorkflowResolverService.name);

  constructor(private readonly ruleEvaluatorService: RuleEvaluatorService) {}

  async resolveApprovalWorkflowMatching(
    queryRunnerManager: EntityManager,
    createRequestData: CreateRequestDto,
  ) {
    const approvalWorkflowRepository = queryRunnerManager.getRepository(
      ApprovalWorkflowEntity,
    );

    const approvalWorkflows = await approvalWorkflowRepository
      .createQueryBuilder('approvalWorkflow')
      .leftJoinAndSelect(
        'approvalWorkflow.approval_workflow_condition',
        'approval_workflow_condition',
      )
      .select([
        'approvalWorkflow.id',
        'approvalWorkflow.sequence_order',
        'approvalWorkflow.trigger_filter',
        'approval_workflow_condition.sequence_order',
        'approval_workflow_condition.logical_operator',
        'approval_workflow_condition.rule_type',
        'approval_workflow_condition.column_name',
        'approval_workflow_condition.column_id',
        'approval_workflow_condition.operator',
        'approval_workflow_condition.values',
      ])
      .where('approvalWorkflow.is_active = :status', { status: true })
      .orderBy('approvalWorkflow.sequence_order', 'ASC')
      .getMany();

    return this.filterMatchingApprovalWorkflowRules(
      approvalWorkflows,
      createRequestData,
    );
  }

  private async filterMatchingApprovalWorkflowRules(
    approvalWorkflows: ApprovalWorkflowEntity[],
    createRequestData: CreateRequestDto,
  ): Promise<ApprovalWorkflowEntity | null> {
    const allCasesRules = approvalWorkflows.filter(
      (rule) => rule.trigger_filter === TriggerFilterType.ALL_CASES,
    );
    const filterCriteriaRules = approvalWorkflows.filter(
      (rule) =>
        rule.trigger_filter === TriggerFilterType.FILTER_CRITERIA &&
        rule.approval_workflow_condition?.length > 0,
    );

    const transformedRequestData =
      this.transformCreateRequestData(createRequestData);

    const conditionAccessKey = 'approval_workflow_condition';

    const matchedConditionalRules =
      await this.ruleEvaluatorService.evaluateRules(
        filterCriteriaRules,
        transformedRequestData,
        conditionAccessKey,
        RuleEvaluationMode.ALL_MATCH,
      );

    const matchedRules = [...allCasesRules, ...matchedConditionalRules];

    if (matchedRules.length === 0) return null;
    return matchedRules.reduce((lowest, current) =>
      current.sequence_order < lowest.sequence_order ? current : lowest,
    );
  }

  transformCreateRequestData(
    createRequestData: CreateRequestDto,
  ): FormInputInterface {
    const input: FormInputInterface = {};

    input['form_type_id'] = createRequestData.form_type_id;

    for (const formField of createRequestData.formData.formFields) {
      input[formField.form_field_id] = formField.rawValue;
    }

    return input;
  }
}
