import { Uuid } from 'src/common/types/common.type';
import { Expose } from 'class-transformer';
import { AnalyticsComponentType } from 'src/constants/enums/analytics.enums';

export class DashboardComponentListDto {
  @Expose()
  id: Uuid;

  @Expose()
  component_type: AnalyticsComponentType;

  @Expose()
  sequence_order: number;

  @Expose()
  kpi_component_id?: Uuid;

  @Expose()
  chart_component_id?: Uuid;
}
