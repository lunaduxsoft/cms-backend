import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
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
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { ApprovalLevelsDto } from './approval-levels.dto';

export class CreateApprovalWorkflowDto {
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
  @IsPositive()
  sequence_order: number;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @ApiProperty({ type: CommonRuleConditionDto })
  @ValidateIf((o) => o.trigger_filter === TriggerFilterType.FILTER_CRITERIA)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rule_conditions: CommonRuleConditionDto[];

  @ApiProperty({ type: ApprovalLevelsDto })
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApprovalLevelsDto)
  approval_levels: ApprovalLevelsDto[];
}
