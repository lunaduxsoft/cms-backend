import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CriteriaParserService } from 'src/api/rule-evaluator/parser/criteria-parser.service';
import { Uuid } from 'src/common/types/common.type';
import { EntityManager } from 'typeorm';
import { transformCaseData } from 'src/utils/helper-functions/transform-case-data.util';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseDataLoaderService } from '../loader-service/case-data-loader.service';
import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';

@Injectable()
export class WorkflowGroupConditionEvaluator {
  private readonly logger = new Logger(WorkflowGroupConditionEvaluator.name);

  constructor(
    private readonly criteriaParserService: CriteriaParserService,
    private readonly caseDataLoaderService: CaseDataLoaderService,
  ) {}

  async evaluateWorkflowGroupRules(
    queryRunnerManager: EntityManager,
    workflowGroup: CaseWorkflowGroupLevelEntity,
    caseId: Uuid,
  ): Promise<boolean> {
    const caseData = await this.caseDataLoaderService.loadCaseData(
      queryRunnerManager,
      caseId,
    );
    const transformedCaseData = transformCaseData(caseData);

    try {
      const normalizedInput: FormInputInterface = Object.fromEntries(
        Object.entries(transformedCaseData).map(([key, value]) => [
          String(key),
          value,
        ]),
      );

      const conditions = workflowGroup.case_group_condition;

      return this.criteriaParserService.evaluate(conditions, normalizedInput);
    } catch (error) {
      logError(
        'Error evaluating workflow group level rules',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to evaluate Workflow Group Level Rules',
      );
    }
  }
}
