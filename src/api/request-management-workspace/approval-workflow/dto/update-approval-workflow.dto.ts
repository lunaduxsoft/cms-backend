import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsOptional,
  IsString,
  ValidateNested,
} from 'class-validator';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';
import { ApprovalLevelsDto } from './approval-levels.dto';

export class UpdateApprovalWorkflowDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty()
  @IsOptional()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rule_conditions: CommonRuleConditionDto[];

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ApprovalLevelsDto)
  approval_levels: ApprovalLevelsDto[];
}
