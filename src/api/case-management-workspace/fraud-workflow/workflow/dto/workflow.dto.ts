import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonRuleConditionListDto } from 'src/common/dto/common-rule-condition-list.dto';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowGroupLevelListDto } from '../../workflow-group-level/dto/workflow-group-list.dto';

export class WorkflowDto {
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
  is_active: boolean;

  @ApiProperty()
  @Expose()
  criteria_pattern: string;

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
  workflow_rules: CommonRuleConditionListDto;

  @ApiProperty()
  @Expose()
  @Type(() => WorkflowGroupLevelListDto)
  workflow_group_level: WorkflowGroupLevelListDto;
}
