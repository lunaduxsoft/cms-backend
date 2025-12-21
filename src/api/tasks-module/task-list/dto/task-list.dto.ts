import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class TaskListDto {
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
  form_type_id: Uuid;

  @ApiProperty()
  @Expose()
  form_id: Uuid;

  @ApiProperty()
  @Expose()
  group_id: Uuid;

  @ApiProperty()
  @Expose()
  is_active: boolean;
}
