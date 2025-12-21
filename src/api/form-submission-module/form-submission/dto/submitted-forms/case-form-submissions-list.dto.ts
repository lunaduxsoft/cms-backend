import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class CaseFormSubmissionListDto {
  @Expose()
  columns: string[];

  @Expose()
  rows: Array<{
    [key: string]: string;
  }>;
}
