import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { FormFieldDto } from '../../form-field/dto/form-field.dto';
import { ApiProperty } from '@nestjs/swagger';

export class PageDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  sequence_order: number;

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

  @ApiProperty({ type: FormFieldDto })
  @Expose()
  @Type(() => FormFieldDto)
  formFields?: FormFieldDto[];
}
