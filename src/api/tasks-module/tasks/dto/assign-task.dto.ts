import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class AssignTaskDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  task_list_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  assigned_user_id: Uuid;
}
