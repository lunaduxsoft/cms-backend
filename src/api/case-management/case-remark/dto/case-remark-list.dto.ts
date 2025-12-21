import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseRemarkListDto {
  @Expose()
  id: Uuid;

  @Expose()
  remark: string;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}
