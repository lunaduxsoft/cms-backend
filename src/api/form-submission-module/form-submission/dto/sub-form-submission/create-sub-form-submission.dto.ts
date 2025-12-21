import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { CreateFormFieldSubmissionDto } from '../form-field-submission/create-form-field-submission.dto';
import { Type } from 'class-transformer';
export class CreateSubFormSubmissionDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  formFields: CreateFormFieldSubmissionDto[];
}
