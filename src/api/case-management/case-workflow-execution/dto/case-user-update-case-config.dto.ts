import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CaseUserUpdateCaseConfigSnapshotDto {
  @Expose()
  case_status_id: Uuid;

  @Expose()
  case_sub_status_id: Uuid;
}
