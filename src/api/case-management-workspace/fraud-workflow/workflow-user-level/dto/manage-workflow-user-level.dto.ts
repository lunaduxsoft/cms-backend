import { IsNotEmpty, IsUUID, IsArray } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { CreateUserLevelsDto } from './create-workflow-user-level.dto';
import { UpdateUserLevelsDto } from './update-workflow-user-level.dto';
import { ApiProperty } from '@nestjs/swagger';

export class ManageWorkflowUserLevelsDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_group_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  user_levels: (CreateUserLevelsDto | UpdateUserLevelsDto)[];
}
