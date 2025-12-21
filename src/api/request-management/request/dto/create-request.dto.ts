import { Type } from 'class-transformer';
import {
  IsNotEmpty,
  ValidateNested,
  IsUUID,
  IsOptional,
  IsString,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { CreateRequestFormSubmissionDto } from './create-request-form-submission.dto';

export class CreateRequestDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsNotEmpty()
  @Type(() => CreateRequestFormSubmissionDto)
  @ValidateNested({ each: true })
  formData: CreateRequestFormSubmissionDto;

  @IsOptional()
  @IsString()
  reference_id?: string;
}
