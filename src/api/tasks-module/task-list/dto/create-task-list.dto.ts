import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateTaskListDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty()
  @IsOptional()
  @IsString()
  description: string;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  group_id: Uuid;
}
