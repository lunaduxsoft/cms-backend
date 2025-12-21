import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class FormFieldDependencyListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  control_field: MinimalObjectDto;

  @ApiProperty({ type: MinimalObjectDto })
  @Expose()
  @Type(() => MinimalObjectDto)
  dependent_field: MinimalObjectDto;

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
}
