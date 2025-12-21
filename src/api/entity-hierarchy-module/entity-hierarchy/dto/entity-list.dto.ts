import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class EntityListDto {
  @Expose()
  id: Uuid;

  @Expose()
  reference_id?: string;

  @Expose()
  name: string;

  @Expose()
  is_active: boolean;
}
