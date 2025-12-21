import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseGroupLevelListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  group: MinimalObjectDto;
}
