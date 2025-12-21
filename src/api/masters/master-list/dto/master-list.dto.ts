import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ProductKey } from 'src/constants/enums/system.enums';

export class MasterListDto {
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
