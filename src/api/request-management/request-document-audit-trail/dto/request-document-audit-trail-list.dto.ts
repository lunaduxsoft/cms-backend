import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';

export class RequestDocumentAuditTraliListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_id: Uuid;

  @ApiProperty()
  @Expose()
  request_document_type: RequestDocumentType;

  @ApiProperty()
  @Expose()
  action_category: string;

  @ApiProperty()
  @Expose()
  filename: string;

  @ApiProperty()
  @Expose()
  key: string;

  @ApiProperty()
  @Expose()
  mimetype: string;

  @ApiProperty()
  @Expose()
  performed_by_user: string;

  @ApiProperty()
  @Expose()
  downloadUrl: string;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  uploaded_at: Date;
}
