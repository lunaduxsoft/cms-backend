import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';

export class CreateRequestFormSubmissionDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateFormFieldSubmissionDto)
  formFields: CreateFormFieldSubmissionDto[];
}
