import {
  ArrayMinSize,
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

export class CommonRuleTriggerConditionDto {
  @IsNotEmpty()
  @IsEnum(RulesLogicalOperator)
  logical_operator: RulesLogicalOperator;

  @IsNotEmpty()
  @IsEnum(RuleType)
  rule_type: RuleType;

  @IsNotEmpty()
  @IsEnum(DBFields)
  column_name: DBFields;

  @IsNotEmpty()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @IsArray()
  @IsNotEmpty({ each: true })
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  values: Uuid[];
}
