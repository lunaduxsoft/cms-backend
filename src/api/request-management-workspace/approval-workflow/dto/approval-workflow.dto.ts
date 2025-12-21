import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonRuleConditionListDto } from 'src/common/dto/common-rule-condition-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalLevelsDto } from './approval-levels.dto';

export class ApprovalWorkflowDto {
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

  @ApiProperty({ type: CommonRuleConditionListDto })
  @Expose()
  @Type(() => CommonRuleConditionListDto)
  approval_workflow_condition: CommonRuleConditionListDto;

  @ApiProperty({ type: ApprovalLevelsDto })
  @Expose()
  @Type(() => ApprovalLevelsDto)
  approval_workflow_levels: ApprovalLevelsDto;
}
