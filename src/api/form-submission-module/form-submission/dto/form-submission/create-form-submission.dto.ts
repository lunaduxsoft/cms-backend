import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { CreateFormFieldSubmissionDto } from '../form-field-submission/create-form-field-submission.dto';
import { Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

export class CreateFormSubmissionDto {
  @ApiProperty()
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
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  formFields: CreateFormFieldSubmissionDto[];
}
