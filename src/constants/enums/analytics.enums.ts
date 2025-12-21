export enum AnalyticsComponentType {
  KPI = 'KPI',
  CHART = 'CHART',
}

export enum KPIGraphType {
  STANDARD = 'STANDARD',
  GROWTH_INDEX = 'GROWTH_INDEX',
  BASIC = 'BASIC',
  SCORECARD = 'SCORECARD',
  RANKINGS = 'RANKINGS',
}

export enum KPIMetric {
  COUNT = 'COUNT',
  AMOUNT = 'AMOUNT',
}

export enum KPIMetricSubtype {
  SUM = 'SUM',
  MINIMUM = 'MINIMUM',
  MAXIMUM = 'MAXIMUM',
  AVERAGE = 'AVERAGE',
}

export enum AnalyticsDurationType {
  TODAY = 'TODAY',
  THIS_WEEK = 'THIS_WEEK',
  THIS_MONTH = 'THIS_MONTH',
  THIS_YEAR = 'THIS_YEAR',
  LAST = 'LAST',
  CUSTOM = 'CUSTOM',
}

export enum AnalyticsCompareToType {
  PREVIOUS_PERIOD = 'PREVIOUS_PERIOD',
  SAME_PERIOD_LAST_YEAR = 'SAME_PERIOD_LAST_YEAR',
}

export enum CompareObjectiveType {
  POSITIVE = 'POSITIVE',
  NEGATIVE = 'NEGATIVE',
}

export enum ChartsGraphType {
  COLUMN = 'COLUMN',
  STACKED_COLUMN = 'STACKED_COLUMN',
  DONUT = 'DONUT',
  PIE = 'PIE',
  BAR = 'BAR',
  STACKED_BAR = 'STACKED_BAR',
  LINE = 'LINE',
  TABLE = 'TABLE',
  AREA = 'AREA',
}

export enum ChartsMeasure {
  COUNT = 'COUNT',
  AMOUNT = 'AMOUNT',
}

export enum ChartsMeasureSubtype {
  SUM = 'SUM',
  MINIMUM = 'MINIMUM',
  MAXIMUM = 'MAXIMUM',
  AVERAGE = 'AVERAGE',
}

export enum AnalyticsGroupingType {
  DAY = 'DAY',
  MONTH = 'MONTH',
  YEAR = 'YEAR',
  CUSTOM = 'CUSTOM',
}

export enum AnalyticsSortByType {
  LABEL_ASCENDING = 'LABEL_ASCENDING',
  LABEL_DESCENDING = 'LABEL_DESCENDING',
  VALUE_ASCENDING = 'VALUE_ASCENDING',
  VALUE_DESCENDING = 'VALUE_DESCENDING',
  NONE = 'NONE',
}

export enum AnalyticsGroupingColumnType {
  STATIC = 'STATIC',
  FORMFIELD = 'FORMFIELD',
  ENTITY_MAPPING = 'ENTITY_MAPPING',
}

export enum AnalyticsDBFields {
  product_type_id = 'product_type_id',
  assigned_group_id = 'assigned_group_id',
  incident_categorization_id = 'incident_categorization_id',
  is_active = 'is_active', //incident status
  case_status_id = 'case_status_id',
  case_sub_status_id = 'case_sub_status_id',
  created_at = 'created_at',
  updated_at = 'updated_at',
  created_by = 'created_by',
}
