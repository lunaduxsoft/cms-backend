import { Injectable } from '@nestjs/common';
import { FormInputInterface } from 'src/common/interface/form-input.interface';
import { FormRulesEntity } from '../form-rules/entities/form-rules.entity';
import { RuleEvaluatorUtils } from './utils/rule-evaluator.utils';

@Injectable()
export class CompiledRuleEvaluatorService {
  evaluate(
    rules: FormRulesEntity[],
    input: FormInputInterface,
  ): FormRulesEntity | null {
    const normalizedInput: FormInputInterface = Object.fromEntries(
      Object.entries(input).map(([key, value]) => [String(key), value]),
    );

    const compiledRules = rules
      .sort((a, b) => a.sequence_order - b.sequence_order)
      .map((rule) => {
        const conditions = rule.form_rule_condition.map(
          ({ column_id, column_name, values, operator }) => {
            const key = column_id || column_name;

            return (input: FormInputInterface) =>
              RuleEvaluatorUtils.evaluateCondition(
                input[key],
                operator,
                values,
              );
          },
        );

        return {
          rule,
          evaluate: (input: FormInputInterface) =>
            conditions.every((fn) => fn(input)),
        };
      });

    for (const compiled of compiledRules) {
      if (compiled.evaluate(normalizedInput)) {
        return compiled.rule;
      }
    }

    return null;
  }
}
