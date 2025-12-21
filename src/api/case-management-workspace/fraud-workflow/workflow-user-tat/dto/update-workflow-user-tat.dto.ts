import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsNumber, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateWorkflowUserTatDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsNumber()
  tat_days: number;
}
