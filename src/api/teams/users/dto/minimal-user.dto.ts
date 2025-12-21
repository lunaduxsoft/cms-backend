import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class MinimalUserDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  name?: string;

  @ApiProperty()
  @Expose()
  first_name: string;

  @ApiProperty()
  @Expose()
  middle_name: string;

  @ApiProperty()
  @Expose()
  last_name: string;

  @ApiProperty()
  @Expose()
  email_id?: string;
}
