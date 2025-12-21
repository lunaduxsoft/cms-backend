import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { FieldDto } from 'src/api/forms-and-fields/fields/dto/field.dto';
import { ApiProperty } from '@nestjs/swagger';

export class FormFieldDropDownDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty({ type: FieldDto })
  @Expose()
  @Type(() => FieldDto)
  field: FieldDto;
}
