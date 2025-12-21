import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RuleEvaluationMode } from 'src/constants/enums/rule-conditions.enums';
import { CriteriaParserService } from '../parser/criteria-parser.service';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { operatorSelector } from '../json/operator-selector';

@Injectable()
export class RuleEvaluatorService {
  private readonly logger = new Logger(RuleEvaluatorService.name);

  constructor(private readonly criteriaParserService: CriteriaParserService) {}

  async evaluateRules(
    rules: any[] | any,
    input: FormInputInterface,
    conditionAccessKey: string,
    evaluationMode: RuleEvaluationMode = RuleEvaluationMode.FIRST_MATCH,
  ): Promise<any[] | any | null> {
    const normalizedRules = Array.isArray(rules) ? rules : [rules];

    const sortedRules = normalizedRules.sort(
      (a, b) => a.sequence_order - b.sequence_order,
    );
    const matchedRules = [];

    try {
      const normalizedInput: FormInputInterface = Object.fromEntries(
        Object.entries(input).map(([key, value]) => [String(key), value]),
      );

      for (const rule of sortedRules) {
        const conditions = rule[conditionAccessKey];

        const isMatch = this.criteriaParserService.evaluate(
          conditions,
          normalizedInput,
        );

        if (isMatch) {
          if (evaluationMode === RuleEvaluationMode.FIRST_MATCH) {
            return rule;
          } else {
            matchedRules.push(rule);
          }
        }
      }
      return evaluationMode === RuleEvaluationMode.ALL_MATCH
        ? matchedRules
        : null;
    } catch (error) {
      logError('Error evaluating rules', this.logger, error);
      throw new InternalServerErrorException('Failed to evaluate Form Rules');
    }
  }

  getRuleOperator(): CommonResponseDto {
    return {
      data: operatorSelector,
    };
  }
}
