import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class HolidayListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  @Type(() => Date)
  date: Date;

  @Expose()
  reference_id?: string;

  @Expose()
  is_active: boolean;
}
