export enum RuleEvaluationMode {
  FIRST_MATCH = 'FIRST_MATCH',
  ALL_MATCH = 'ALL_MATCH',
}

export enum TriggerFilterType {
  ALL_CASES = 'ALL_CASES',
  FILTER_CRITERIA = 'FILTER_CRITERIA',
}

export enum DBFields {
  product_type_id = 'product_type_id',
  form_type_id = 'form_type_id',
  incident_categorization_id = 'incident_categorization_id',
  case_status_id = 'case_status_id',
  assigned_group_id = 'assigned_group_id',
  case_sub_status_id = 'case_sub_status_id',
  is_active = 'is_active',
}

export enum RulesOperator {
  EQUALS = 'EQUALS',
  NOTEQUALS = 'NOTEQUALS',
  IS_ANY_OF = 'IS_ANY_OF',
  IS_NOT_ANY_OF = 'IS_NOT_ANY_OF',
  IN = 'IN',
  NOT_IN = 'NOT_IN',
  GREATER_THAN = 'GREATER_THAN',
  LESS_THAN = 'LESS_THAN',
  GREATER_THAN_OR_EQUAL = 'GREATER_THAN_OR_EQUAL',
  LESS_THAN_OR_EQUAL = 'LESS_THAN_OR_EQUAL',
  BETWEEN = 'BETWEEN',
  NOT_BETWEEN = 'NOT_BETWEEN',
  TODAY = 'TODAY',
  YESTERDAY = 'YESTERDAY',
  TILL_TODAY = 'TILL_TODAY',
  TILL_YESTERDAY = 'TILL_YESTERDAY',
  THIS_WEEK = 'THIS_WEEK',
  LAST_WEEK = 'LAST_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  LAST_MONTH = 'LAST_MONTH',
}

export enum RulesLogicalOperator {
  WHEN = 'WHEN',
  OR = 'OR',
  AND = 'AND',
}

export enum RuleType {
  STATIC = 'STATIC',
  FORMFIELD = 'FORMFIELD',
  ENTITY_MAPPING = 'ENTITY_MAPPING',
}

export enum RuleTriggerType {
  ASSIGNED_USER = 'ASSIGNED_USER',
  TRIGGER_CONDITION = 'TRIGGER_CONDITION',
}

export enum FormRulesFilter {
  product_type_id = 'product_type_id',
}
