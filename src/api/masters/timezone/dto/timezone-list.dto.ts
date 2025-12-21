import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class TimezoneListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  offset: string;

  @Expose()
  region: string;

  @Expose()
  reference_id?: string; 
  
  @Expose()
  isAcitve: boolean;
}
