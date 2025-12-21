import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormEntryType } from 'src/constants/enums/form-fields.enum';
import { PageDto } from '../../page/dto/page.dto';
import { ApiProperty } from '@nestjs/swagger';
import { ProductKey } from 'src/constants/enums/system.enums';

export class FormDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  product_key: ProductKey;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty({ enum: FormEntryType })
  @Expose()
  form_entry_type: FormEntryType;

  @ApiProperty()
  @Expose()
  version: string;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  form_types: MinimalObjectDto[];

  @ApiProperty({ type: PageDto })
  @Expose()
  @Type(() => PageDto)
  pages: PageDto[];
}
