import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  isPositive,
  IsString,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { CommonNotificationActionDto } from 'src/common/dto/common-notification-action.dto';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { CommonRuleTriggerConditionDto } from 'src/common/dto/common-rule-trigger-conditions.dto';
import {
  RuleTriggerType,
  TriggerFilterType,
} from 'src/constants/enums/rule-conditions.enums';

export class CreateCaseWorkflowUpdateRuleDto {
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
  sequence_order;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(RuleTriggerType)
  rule_trigger: RuleTriggerType;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @ApiProperty()
  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleTriggerConditionDto)
  rule_trigger_conditions: CommonRuleTriggerConditionDto;

  @ApiProperty()
  @ValidateIf((o) => o.trigger_filter === TriggerFilterType.FILTER_CRITERIA)
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rule_conditions: CommonRuleConditionDto[];

  @ApiProperty()
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonNotificationActionDto)
  rule_actions: CommonNotificationActionDto[];
}
