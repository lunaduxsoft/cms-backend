import { IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UploadCaseDocumentDto {
  @IsNotEmpty()
  @IsUUID('4')
  case_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  case_group_level_id: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  case_group_document_id: Uuid;
}
