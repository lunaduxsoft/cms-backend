import { IsNotEmpty, IsUUID, IsString, IsOptional } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

//pratham
export class UpdateFormSubmissionMultipartDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsString()
  formFields?: string; // JSON string

  @IsOptional()
  attachments?: any; // JSON string
}
