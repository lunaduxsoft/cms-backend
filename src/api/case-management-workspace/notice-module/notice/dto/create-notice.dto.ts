import {
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { CreateFormFieldSubmissionDto } from 'src/api/form-submission-module/form-submission/dto/form-field-submission/create-form-field-submission.dto';
import { Uuid } from 'src/common/types/common.type';

export class CreateNoticeDto {
  @IsOptional()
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
