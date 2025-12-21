import { ApiProperty } from '@nestjs/swagger';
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
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { OnlyOnePresent } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/validators/only-one-present.validator';
import { CommonNotificationActionDto } from 'src/common/dto/common-notification-action.dto';
import { CommonRuleConditionDto } from 'src/common/dto/common-rule-condition.dto';
import { Uuid } from 'src/common/types/common.type';
import {
  OffsetDirectionType,
  TatType,
} from 'src/constants/enums/case-management/tat.enums';

export class UpdateCaseWorkflowTimeTriggerRuleDto {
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
  @IsNumber()
  @IsPositive()
  sequence_order;

  @ApiProperty()
  @IsOptional()
  @IsNotEmpty()
  @IsEnum(TatType)
  tat_type: TatType;

  @ApiProperty()
  @IsOptional()
  @IsEnum(OffsetDirectionType)
  tat_offset_direction: OffsetDirectionType;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  tat_offset_days: number;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_type_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_field_id?: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  form_field_offset_days: number;

  @ApiProperty()
  @IsOptional()
  @IsEnum(OffsetDirectionType)
  form_field_offset_direction: OffsetDirectionType;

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
  @Type(() => CommonNotificationActionDto)
  rule_actions: CommonNotificationActionDto[];

  @OnlyOnePresent('tat_offset_days', 'form_field_offset_days', {
    message:
      'Only one of tat_offset_days or form_field_offset_days should be provided.',
  })
  _mutualExclusiveCheckOffsetDays: any;

  @OnlyOnePresent('tat_offset_direction', 'form_field_offset_direction', {
    message:
      'Only one of tat_offset_direction or form_field_offset_direction should be provided.',
  })
  _mutualExclusiveCheckOffsetDirection: any;
}
