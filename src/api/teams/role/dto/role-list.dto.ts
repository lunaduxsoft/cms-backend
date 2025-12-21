import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class RoleListDto {
  @Expose()
  reference_id?: string;

  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  is_active: boolean;
}
