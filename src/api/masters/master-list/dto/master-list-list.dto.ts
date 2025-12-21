import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ProductKey } from 'src/constants/enums/system.enums';

export class MasterListListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  product_key: ProductKey;

  @Expose()
  is_active: boolean;
}
