import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UpdateTaskListDto {
  @ApiProperty()
  @IsOptional()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsOptional()
  @IsUUID('4')
  group_id: Uuid;
}
