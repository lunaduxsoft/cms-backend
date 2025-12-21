import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonNotificationActionLiistDto } from 'src/common/dto/common-notification-action-list.dto';
import { CommonRuleConditionListDto } from 'src/common/dto/common-rule-condition-list.dto';
import { CommonRuleTriggerConditionListDto } from 'src/common/dto/common-rule-trigger-condition-list.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseWorkflowUpdateRuleDto {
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
  rule_trigger: string;

  @ApiProperty()
  @Expose()
  trigger_filter: string;

  @ApiProperty()
  @Expose()
  criteria_pattern?: string;

  @ApiProperty()
  @Expose()
  is_active: boolean;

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
  @Type(() => CommonRuleTriggerConditionListDto)
  case_workflow_update_trigger_condition: CommonRuleTriggerConditionListDto;

  @ApiProperty()
  @Expose()
  @Type(() => CommonRuleConditionListDto)
  case_workflow_update_condition: CommonRuleConditionListDto;

  @ApiProperty()
  @Expose()
  @Type(() => CommonNotificationActionLiistDto)
  case_workflow_update_notification_action: CommonNotificationActionLiistDto;
}
