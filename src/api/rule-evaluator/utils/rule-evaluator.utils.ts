import { BadRequestException } from '@nestjs/common';
import { RulesOperator } from 'src/constants/enums/rule-conditions.enums';

export class RuleEvaluatorUtils {
  static evaluateCondition(
    inputValue: string | number | boolean | null,
    operator: RulesOperator,
    values: (string | number | boolean)[],
  ): boolean {
    if (inputValue === undefined || inputValue === null) return false;

    switch (operator) {
      case RulesOperator.EQUALS:
        return inputValue === values[0];

      case RulesOperator.NOTEQUALS:
        return inputValue !== values[0];

      case RulesOperator.IS_ANY_OF:
        return values.includes(inputValue);

      case RulesOperator.IS_NOT_ANY_OF:
        return !values.includes(inputValue);

      case RulesOperator.GREATER_THAN:
        return +inputValue > +values[0];

      case RulesOperator.LESS_THAN:
        return +inputValue < +values[0];

      case RulesOperator.GREATER_THAN_OR_EQUAL:
        return +inputValue >= +values[0];

      case RulesOperator.LESS_THAN_OR_EQUAL:
        return +inputValue <= +values[0];

      case RulesOperator.BETWEEN:
        if (values.length < 2) {
          throw new BadRequestException(
            'BETWEEN operator requires two values.',
          );
        }
        return (
          Number(inputValue) >= Number(values[0]) &&
          Number(inputValue) <= Number(values[1])
        );

      default:
        throw new BadRequestException(`Unknown operator: ${operator}`);
    }
  }
}
