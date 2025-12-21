import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';

export class CaseSubStatusTatDetailDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => Date)
  case_tat_action_date: Date;

  @Expose()
  tat_days: number;

  @Expose()
  @Type(() => Date)
  tat_due_date: Date;

  @Expose()
  tat_status: TatStatus;
}
