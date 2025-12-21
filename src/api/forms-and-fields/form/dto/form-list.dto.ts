import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormEntryType, FormType } from 'src/constants/enums/form-fields.enum';
import { ProductKey } from 'src/constants/enums/system.enums';

export class FormListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty({ enum: ProductKey })
  @Expose()
  product_key: ProductKey;

  @ApiProperty({ enum: FormType })
  @Expose()
  type: FormType;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  form_entry_type: FormEntryType;

  @ApiProperty()
  @Expose()
  version: string;

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty()
  @Expose()
  created_at: string;

  @ApiProperty()
  @Expose()
  updated_at: string;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  form_types: MinimalObjectDto[];
}
