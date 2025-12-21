import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

export class CommonRuleConditionListDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  logical_operator: RulesLogicalOperator;

  @Expose()
  column_name: DBFields;

  @Expose()
  form_type_id?: Uuid;

  @Expose()
  form_id?: Uuid;

  @Expose()
  column_id?: Uuid;

  @Expose()
  operator: RulesOperator;

  @Expose()
  rule_type: RuleType;

  @Expose()
  values: Uuid[];
}
