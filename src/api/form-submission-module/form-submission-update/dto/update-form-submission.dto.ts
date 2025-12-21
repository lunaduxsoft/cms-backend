import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsUUID, ValidateNested } from 'class-validator';
import { UpdateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/update-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';

export class UpdateFormSubmissionDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateFormFieldSubmissionDto)
  formFields: UpdateFormFieldSubmissionDto[];
}
