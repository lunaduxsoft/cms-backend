import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';

export class InvestigationDocumentListDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_id: Uuid;

  @Expose()
  investigation_mapping_id: Uuid;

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
