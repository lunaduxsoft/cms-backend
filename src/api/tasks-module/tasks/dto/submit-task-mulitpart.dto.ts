import { IsNotEmpty, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApiProperty } from '@nestjs/swagger';

export class SubmitTaskMultipartDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  task_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  formFields: string;
}
