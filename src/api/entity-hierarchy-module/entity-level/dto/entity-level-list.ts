import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class EntityLevelListDto {
  @Expose()
  id: Uuid;

  @Expose()
  reference_id?: string;

  @Expose()
  name: string;

  @Expose()
  level_hierarchy: number;

  @Expose()
  is_active: boolean;
}
