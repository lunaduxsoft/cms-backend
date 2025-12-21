import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';

export class CountryDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  short_name: string;

  @Expose()
  time_zone: string;

  @Expose()
  country_code: string;

  @Expose()
  utc_offset: string;

  @Expose()
  reference_id?: string;

  @Expose()
  is_active: boolean;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Expose()
  @Type(() => Date)
  deleted_at: Date;
}
