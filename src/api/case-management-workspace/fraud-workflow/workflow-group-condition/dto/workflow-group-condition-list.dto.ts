import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { ExecuteGroupAction } from 'src/constants/enums/case-management/fraud-workflow.enums';

class WorkflowGroup {
  @ApiProperty()
  @Expose()
  criteria_pattern: string;

  @ApiProperty()
  @Expose()
  execute_group_action: ExecuteGroupAction;
}

export class WorkflowGroupConditionListDto {
  @ApiProperty()
  @Expose()
  @Type(() => WorkflowGroup)
  workflow_group: WorkflowGroup;

  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  logical_operator: RulesLogicalOperator;

  @ApiProperty()
  @Expose()
  column_name: DBFields;

  @ApiProperty()
  @Expose()
  column_id: Uuid;

  @ApiProperty()
  @Expose()
  operator: RulesOperator;

  @ApiProperty()
  @Expose()
  values: Uuid[];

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
}
