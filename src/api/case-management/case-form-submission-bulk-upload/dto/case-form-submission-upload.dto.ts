import { IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class CaseFormBulkUploadDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_form_mapping_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;
}
