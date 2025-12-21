import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

export class GroupListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  reference_id?: string;

  @Expose()
  @Type(() => MinimalUserDto)
  group_head: MinimalUserDto;

  @Expose()
  is_active: boolean;
}
