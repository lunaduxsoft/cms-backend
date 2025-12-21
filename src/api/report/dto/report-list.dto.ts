import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';

export class ReportListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  created_at: string;
}
