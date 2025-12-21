import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class StateListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  state_code: string;

  @Expose()
  reference_id?: string;

  @Expose()
  is_active: boolean;
}
