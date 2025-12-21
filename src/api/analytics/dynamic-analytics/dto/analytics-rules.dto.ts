import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { OnlyOnePresent } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/validators/only-one-present.validator';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

export class AnalyticsRulesDto {
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @IsNotEmpty()
  @IsEnum(RulesLogicalOperator)
  logical_operator: RulesLogicalOperator;

  @IsNotEmpty()
  @IsEnum(RuleType)
  rule_type: RuleType;

  @IsOptional()
  @IsEnum(DBFields)
  column_name?: DBFields;

  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsOptional()
  @IsUUID('4')
  form_id: Uuid;

  @IsOptional()
  @IsString()
  form_field_id: Uuid;

  @IsOptional()
  @IsString()
  column_id?: string;

  @IsNotEmpty()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @IsArray()
  @IsNotEmpty()
  @IsUUID('4', { each: true })
  values: Uuid[];

  @OnlyOnePresent('column_name', 'column_id', {
    message: 'Only one of column_name or column_id should be provided.',
  })
  _mutualExclusiveCheck: any;
}
