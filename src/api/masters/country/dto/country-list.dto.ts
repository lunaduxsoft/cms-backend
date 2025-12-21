import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CountryListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  short_name: string;

  @Expose()
  country_code: string;

  @Expose()
  timezone: string;

  @Expose()
  utc_offset: string;

  @Expose()
  reference_id?: string;

  @Expose()
  is_active: boolean;
}
