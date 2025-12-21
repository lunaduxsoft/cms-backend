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
export class CreateFormSubmissionMultipartDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  case_form_mapping_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsString()
  formFields: string; // JSON string

  @ApiProperty()
  @IsOptional()
  @IsString()
  subFormSubmissions?: string;

  @ApiProperty()
  @IsOptional()
  attachments?: any;
}
