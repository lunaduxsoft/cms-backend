import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class InvestigationStageListDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  reference_id?: string;

  @Expose()
  is_active: boolean;
}
