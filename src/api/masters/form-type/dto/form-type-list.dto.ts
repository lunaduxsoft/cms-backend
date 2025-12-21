import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ProductKey } from 'src/constants/enums/system.enums';

export class FormTypeListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  reference_id?: string;

  @ApiProperty()
  @Expose()
  product_key: ProductKey;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description?: string;

  @ApiProperty()
  @Expose()
  is_active: boolean;
}
