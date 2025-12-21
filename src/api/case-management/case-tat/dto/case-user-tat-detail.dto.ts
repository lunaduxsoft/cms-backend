import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';

export class CaseUserTatDetailDto {
  @Expose()
  id: Uuid;

  @Expose()
  case_user_level_id: Uuid;

  @Expose()
  tat_days: number;

  @Expose()
  @Type(() => Date)
  tat_due_date: Date;

  @Expose()
  tat_status: TatStatus;
}
