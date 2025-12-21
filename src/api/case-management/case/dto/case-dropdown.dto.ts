import { ApiProperty } from '@nestjs/swagger';
import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CaseDropdownDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  case_id: string;
}
