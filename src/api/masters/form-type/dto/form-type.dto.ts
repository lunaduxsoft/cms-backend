import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ApiProperty } from '@nestjs/swagger';
import { ProductKey } from 'src/constants/enums/system.enums';

export class FormTypeDto {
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
