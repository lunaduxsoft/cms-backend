import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class NoticeConfigurationDto {
  @Expose()
  id: Uuid;

  @Expose()
  is_enabled: boolean;

  @Expose()
  form_type_id: Uuid;

  @Expose()
  form_id: Uuid;

  @Expose()
  is_inside_case: boolean;

  @Expose()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
