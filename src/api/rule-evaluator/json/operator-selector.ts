import { RulesOperator } from 'src/constants/enums/rule-conditions.enums';

export const operatorSelector = {
  'DROPDOWN SINGLE': [
    RulesOperator.EQUALS,
    RulesOperator.NOTEQUALS,
    RulesOperator.IS_ANY_OF,
    RulesOperator.IS_NOT_ANY_OF,
  ],
  'DROPDOWN MULTI': [RulesOperator.IS_ANY_OF, RulesOperator.IS_NOT_ANY_OF],
  DATE: [
    RulesOperator.EQUALS,
    RulesOperator.NOTEQUALS,
    RulesOperator.GREATER_THAN,
    RulesOperator.LESS_THAN,
    RulesOperator.GREATER_THAN_OR_EQUAL,
    RulesOperator.LESS_THAN_OR_EQUAL,
    RulesOperator.BETWEEN,
  ],
  NUMBER: [
    RulesOperator.EQUALS,
    RulesOperator.NOTEQUALS,
    RulesOperator.GREATER_THAN,
    RulesOperator.LESS_THAN,
    RulesOperator.GREATER_THAN_OR_EQUAL,
    RulesOperator.LESS_THAN_OR_EQUAL,
    RulesOperator.BETWEEN,
  ],
  RADIO: [RulesOperator.EQUALS, RulesOperator.NOTEQUALS],
  CHECKBOX: [RulesOperator.IS_ANY_OF, RulesOperator.IS_NOT_ANY_OF],
};
