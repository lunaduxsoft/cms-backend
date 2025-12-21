import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

class CaseNoticeDocumentDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: Uuid;

  @Expose()
  filename: string;

  @Expose()
  key: string;

  @Expose()
  mimetype: string;

  @Expose()
  @Type(() => MinimalUserDto)
  uploaded: MinimalUserDto[];
}

export class CaseNoticeDto {
  @Expose()
  id: Uuid;

  @Expose()
  remarks: string;

  @Expose()
  @Type(() => MinimalObjectDto)
  notice_type: MinimalObjectDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  notice_channel: MinimalObjectDto;

  @Expose()
  @Type(() => CaseNoticeDocumentDto)
  case_notice_document: CaseNoticeDocumentDto;

  @Expose()
  @Type(() => Date)
  issued_at: Date;

  @Expose()
  @Type(() => Date)
  due_date?: Date;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;
}
