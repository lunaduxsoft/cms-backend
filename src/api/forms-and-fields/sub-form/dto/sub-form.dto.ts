import { ApiProperty } from '@nestjs/swagger';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { FormEntryType } from 'src/constants/enums/form-fields.enum';
import { ProductKey } from 'src/constants/enums/system.enums';
import { PageDto } from '../../page/dto/page.dto';
import { FormFieldDto } from '../../form-field/dto/form-field.dto';

export class SubFormDto {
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

  @ApiProperty({ type: PageDto })
  @Expose()
  @Type(() => PageDto)
  pages?: PageDto[];
}
