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
import { TriggerFilterType } from 'src/constants/enums/rule-conditions.enums';

export class CreateRequestWorkflowSubmissionRuleDto {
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
  @IsEnum(TriggerFilterType)
  trigger_filter: TriggerFilterType;

  @ApiProperty()
  @IsOptional()
  @IsString()
  criteria_pattern: string;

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
