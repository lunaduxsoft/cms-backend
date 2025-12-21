import { IsNotEmpty, IsUUID, IsArray } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { UpdateWorkflowUserTatDto } from './update-workflow-user-tat.dto';
import { CreateWorkflowUserTatDto } from './create-workflow-user-tat.dto';
import { ApiProperty } from '@nestjs/swagger';

export class ManageWorkflowUserTatDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_group_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsArray()
  user_level_tat: (CreateWorkflowUserTatDto | UpdateWorkflowUserTatDto)[];
}
