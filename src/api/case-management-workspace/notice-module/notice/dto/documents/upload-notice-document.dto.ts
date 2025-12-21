import { IsNotEmpty, IsOptional, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';

export class UploadNoticeDocumentDto {
  @IsOptional()
  @IsUUID('4')
  caseId: Uuid;

  @IsNotEmpty()
  @IsUUID('4')
  noticeMappingId: Uuid;
}
