import { Expose } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

export class CommonRuleTriggerConditionListDto {
  @Expose()
  logical_operator: RulesLogicalOperator;

  @Expose()
  rule_type: RuleType;

  @Expose()
  column_name: DBFields;

  @Expose()
  operator: RulesOperator;

  @Expose()
  values: Uuid[];
}
