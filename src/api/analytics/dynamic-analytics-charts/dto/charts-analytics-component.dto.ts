import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { AnalyticsGroupingColumnType } from 'src/constants/enums/analytics.enums';

export class ChartsAnalyticsComponentDto {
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
  charts_measure: string;

  @Expose()
  charts_measure_subtype: string;

  @Expose()
  grouping_type: string;

  @Expose()
  grouping_column_name?: string;

  @Expose()
  grouping_column_id?: string;

  @Expose()
  grouping_column_type?: AnalyticsGroupingColumnType;

  @Expose()
  grouping_form_field_id?: Uuid;

  @Expose()
  grouping_custom_from_date?: Date;

  @Expose()
  grouping_custom_to_date?: Date;

  @Expose()
  grouping_stacked_type?: string;

  @Expose()
  grouping_stacked_column_name?: string;

  @Expose()
  grouping_stacked_column_id?: string;

  @Expose()
  grouping_stacked_column_type?: AnalyticsGroupingColumnType;

  @Expose()
  grouping_stacked_form_field_id?: Uuid;

  @Expose()
  grouping_stacked_custom_from_date?: Date;

  @Expose()
  grouping_stacked_custom_to_date?: Date;

  @Expose()
  sort_by?: string;

  @Expose()
  maximum_grouping?: number;
  
  @Expose()
  computed_charts_data: Object;
}
