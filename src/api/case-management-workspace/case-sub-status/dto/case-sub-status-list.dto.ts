import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class CaseSubStatusListDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  case_status: MinimalObjectDto;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  tat_days?: number;

  @Expose()
  is_active: boolean;
}
