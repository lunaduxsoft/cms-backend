import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsUUID,
  IsString,
  IsNumber,
  IsOptional,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

//pratham
export class CreateSubFormSubmissionMultipartDto {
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

  @ApiProperty()
  @IsOptional()
  attachments?: any;
}
