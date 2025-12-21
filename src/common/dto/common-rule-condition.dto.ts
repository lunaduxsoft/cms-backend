import { ApiProperty } from '@nestjs/swagger';
import {
  ArrayMinSize,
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

export class CommonRuleConditionDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @ApiProperty({ enum: RulesLogicalOperator })
  @IsNotEmpty()
  @IsEnum(RulesLogicalOperator)
  logical_operator: RulesLogicalOperator;

  @ApiProperty({ enum: DBFields })
  @IsOptional()
  @IsEnum(DBFields)
  column_name: DBFields;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsString()
  column_id: string;

  @ApiProperty({ enum: RulesOperator })
  @IsNotEmpty()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @ApiProperty({ enum: RuleType })
  @IsOptional()
  @IsEnum(RuleType)
  rule_type: RuleType;

  @ApiProperty()
  @IsNotEmpty({ each: true })
  @IsArray()
  @ArrayMinSize(1)
  @IsUUID('4', { each: true })
  values: Uuid[];

  @OnlyOnePresent('column_name', 'column_id', {
    message: 'Only one of column_name or column_id should be provided.',
  })
  _mutualExclusiveCheck: any;
}
