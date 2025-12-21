import { Type } from 'class-transformer';
import {
  IsArray,
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  ValidateNested,
} from 'class-validator';
import { CommonNotificationActionDto } from 'src/common/dto/common-notification-action.dto';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

export class UpdateRequestWorkflowSubmissionRuleDto {
  @IsOptional()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  sequence_order;

  @IsOptional()
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonRuleConditionDto)
  rule_conditions: CommonRuleConditionDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CommonNotificationActionDto)
  rule_actions: CommonNotificationActionDto[];
}
