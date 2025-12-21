import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class WorkflowGroupsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  group_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
export class CreateWorkflowGroupDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkflowGroupsDto)
  workflow_groups: WorkflowGroupsDto[];
}
