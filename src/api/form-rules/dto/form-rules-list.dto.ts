import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class FormRuleListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  name: string;

  @ApiProperty()
  @Expose()
  description: string;

  @ApiProperty()
  @Expose()
  is_active: boolean;

  @ApiProperty()
  @Expose()
  created_at: string;
}
