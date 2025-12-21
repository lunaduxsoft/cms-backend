import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class ReorderWorkflowGroupDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}
