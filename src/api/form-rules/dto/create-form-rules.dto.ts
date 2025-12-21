import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { FormRulesFormTypeMapDto } from './form-rules-form-type-map.dto';
import { ApiProperty } from '@nestjs/swagger';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

export class CreateFormRulesDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern?: string;

  @ApiProperty({ type: CommonRuleConditionDto })
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rules: CommonRuleConditionDto[];

  @ApiProperty({ type: FormRulesFormTypeMapDto })
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormRulesFormTypeMapDto)
  form_type_mapping: FormRulesFormTypeMapDto[];
}
