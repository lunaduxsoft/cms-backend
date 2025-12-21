import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonDocumentDto } from 'src/common/dto/common-document.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

class CaseGroupLevelDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto[];
}

export class CaseGroupDocumentListDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: Uuid;

  @Expose()
  @Type(() => CaseGroupLevelDto)
  case_group_level: CaseGroupLevelDto[];

  @Expose()
  name: Uuid;

  @Expose()
  description: Uuid;

  @Expose()
  isMandatory: Uuid;

  @Expose()
  @Type(() => CommonDocumentDto)
  case_document: CommonDocumentDto[];
}
