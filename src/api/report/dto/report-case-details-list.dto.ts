import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ReportDBFields } from 'src/constants/enums/system.enums';

export class ReportCaseDetailsListDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  column_name: ReportDBFields;

  @Expose()
  column_id: string;
}
