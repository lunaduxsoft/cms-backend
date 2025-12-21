import { Expose, Transform, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { FieldType } from 'src/constants/enums/form-fields.enum';
import { FieldOptionEntity } from '../entites/field-option.entity';
import { Uuid } from 'src/common/types/common.type';
import { ApiProperty } from '@nestjs/swagger';

export class FieldListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty({ enum: FieldType })
  @Expose()
  type: FieldType;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  options?: MinimalObjectDto[];

  @ApiProperty()
  @Expose()
  is_active: boolean;
}
