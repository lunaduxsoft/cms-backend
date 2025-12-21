import { Expose, Type } from 'class-transformer';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalOptionDto } from 'src/common/dto/minimal-option.dto';
import { ApiProperty } from '@nestjs/swagger';

export class FieldDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty({ enum: FieldType })
  @Expose()
  type: FieldType;

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty({ type: MinimalOptionDto })
  @Expose()
  @Type(() => MinimalOptionDto)
  options?: MinimalOptionDto[];

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  deleted_at: Date;
}
