import { Expose } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';

export class KPIAnalyticsComponentDto {
  @Expose()
  id: Uuid;

  @Expose()
  analytics_id: Uuid;

  @Expose()
  analytics_sequence_order: number;

  @Expose()
  graph_type: string;

  @Expose()
  name: string;

  @Expose()
  kpi_metric: string;

  @Expose()
  kpi_metric_subtype: string;

  @Expose()
  duration_type: string;

  @Expose()
  compare_type: string;

  @Expose()
  compare_objective: string;

  @Expose()
  computed_kpi_value: number;
}
