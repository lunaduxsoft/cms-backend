import { IsNotEmpty, IsUUID, IsString } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CreateInvestigationMultipartDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  form_id: Uuid;

  @IsNotEmpty()
  @IsString()
  formFields: string;
}
