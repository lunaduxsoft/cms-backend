import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

export class FormFieldDependencyDto {
  @ApiProperty()
  @Expose()
  id: string;

  @ApiProperty()
  @Expose()
  form_id: string;

  @ApiProperty()
  @Expose()
  control_field_id: string;

  @ApiProperty()
  @Expose()
  dependent_field_id: string;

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

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty({ type: MinimalUserDto })
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
