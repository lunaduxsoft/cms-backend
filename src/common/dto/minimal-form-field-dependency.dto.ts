import { Expose } from 'class-transformer';
import { Uuid } from '../types/common.type';
import { ApiProperty } from '@nestjs/swagger';

export class MinimalFormFieldDependencyDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  control_field_id: Uuid;

  @ApiProperty()
  @Expose()
  dependent_field_id: Uuid;

  @ApiProperty()
  @Expose()
  trigger_operator: string;

  @ApiProperty()
  @Expose()
  trigger_value: string[];

  @ApiProperty()
  @Expose()
  is_mandatory: boolean;

  @ApiProperty()
  @Expose()
  set_value: string[];
}
