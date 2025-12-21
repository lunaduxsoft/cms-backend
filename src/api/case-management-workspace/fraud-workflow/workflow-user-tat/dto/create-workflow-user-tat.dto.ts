import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateWorkflowUserTatDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  workflow_user_level_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  tat_days: number;
}
