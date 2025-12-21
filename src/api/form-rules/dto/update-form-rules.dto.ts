import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { FormRulesFormTypeMapDto } from './form-rules-form-type-map.dto';
import { ApiProperty } from '@nestjs/swagger';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

export class UpdateFormRulesDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty()
  @IsPositive()
  @IsOptional()
  @IsNumber()
  sequence_order: number;

  @ApiProperty()
  @IsOptional()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  isRuleUpdated: boolean;

  @ApiProperty({ type: CommonRuleConditionDto })
  @ValidateIf((o) => o.isRuleUpdated)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rules: CommonRuleConditionDto[];

  @ApiProperty()
  @IsNotEmpty()
  @IsBoolean()
  isFormMappingUpdated: boolean;

  @ApiProperty({ type: FormRulesFormTypeMapDto })
  @ValidateIf((o) => o.isFormMappingUpdated)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => FormRulesFormTypeMapDto)
  form_type_mapping?: FormRulesFormTypeMapDto[];
}
