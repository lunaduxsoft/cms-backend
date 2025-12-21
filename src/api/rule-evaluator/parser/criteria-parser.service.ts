import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RuleEvaluatorUtils } from '../utils/rule-evaluator.utils';
import { RulesLogicalOperator } from 'src/constants/enums/rule-conditions.enums';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class CriteriaParserService {
  private readonly logger = new Logger(CriteriaParserService.name);

  evaluate(conditions: any[], input: FormInputInterface): boolean {
    if (!conditions.length) return false;

    try {
      let result: boolean | null = null;

      for (const condition of conditions) {
        const fieldKey = condition.column_name || condition.column_id;
        const inputValue = input[fieldKey];
        const conditionResult = RuleEvaluatorUtils.evaluateCondition(
          inputValue,
          condition.operator,
          condition.values,
        );

        switch (condition.logical_operator) {
          case RulesLogicalOperator.WHEN:
            result = conditionResult;
            break;

          case RulesLogicalOperator.AND:
            result = (result ?? true) && conditionResult;
            break;

          case RulesLogicalOperator.OR:
            result = (result ?? false) || conditionResult;
            break;

          default:
            this.logger.error(
              `Unknown logical operator "${condition.logical_operator}"`,
            );
            result = (result ?? true) && conditionResult; // fallback to AND logic
        }
      }

      return !!result;
    } catch (error) {
      logError('Error parsing rule conditions', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Failed to parse Rule Conditions');
    }
  }
}
