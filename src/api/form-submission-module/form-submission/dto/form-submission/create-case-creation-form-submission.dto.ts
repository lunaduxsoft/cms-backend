import { Type } from 'class-transformer';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { CreateFormFieldSubmissionDto } from '../form-field-submission/create-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';

export class CreateCaseCreationFormSubmissionDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  formFields: CreateFormFieldSubmissionDto[];
}
