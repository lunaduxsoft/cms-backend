import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CaseSubStatusOptionsDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  tat_days?: number;
}
