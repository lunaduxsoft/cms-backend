import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonNotificationActionLiistDto } from 'src/common/dto/common-notification-action-list.dto';
import { CommonRuleConditionListDto } from 'src/common/dto/common-rule-condition-list.dto';
import { Uuid } from 'src/common/types/common.type';
import {
  OffsetDirectionType,
  TatType,
} from 'src/constants/enums/case-management/tat.enums';

export class CaseWorkflowTimeTriggerRuleDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  tat_type: TatType;

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty()
  @Expose()
  tat_offset_direction: OffsetDirectionType;

  @ApiProperty()
  @Expose()
  tat_offset_days: number;

  @ApiProperty()
  @Expose()
  form_type_id?: Uuid;

  @ApiProperty()
  @Expose()
  form_id?: Uuid;

  @ApiProperty()
  @Expose()
  form_field_id?: Uuid;

  @ApiProperty()
  @Expose()
  form_field_offset_days: number;

  @ApiProperty()
  @Expose()
  form_field_offset_direction: OffsetDirectionType;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => CommonRuleConditionListDto)
  case_workflow_time_trigger_condition: CommonRuleConditionListDto;

  @ApiProperty()
  @Expose()
  @Type(() => CommonNotificationActionLiistDto)
  case_workflow_time_trigger_notification_action: CommonNotificationActionLiistDto;
}
