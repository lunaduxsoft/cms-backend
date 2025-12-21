import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

export class AnalyticsRulesListDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  rule_type: RuleType;

  @Expose()
  logical_operator: RulesLogicalOperator;

  @Expose()
  form_type_id: Uuid;

  @Expose()
  form_id: Uuid;

  @Expose()
  column_name: DBFields;

  @Expose()
  column_id: Uuid;

  @Expose()
  operator: RulesOperator;

  @Expose()
  values: Uuid[];
}
