import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { AnalyticsRulesListDto } from '../../dynamic-analytics/dto/analytics-rules-list.dto';

export class ChartsComponentDto {
  @Expose()
  id: Uuid;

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
  grouping_column_name: string;

  @Expose()
  grouping_form_field_id: Uuid;

  @Expose()
  form_type_id?: Uuid;

  @Expose()
  form_id?: Uuid;

  @Expose()
  @Type(() => Date)
  grouping_custom_from_date: Date;

  @Expose()
  @Type(() => Date)
  grouping_custom_to_date: Date;

  @Expose()
  grouping_stacked_type: string;

  @Expose()
  grouping_stacked_column_name: string;

  @Expose()
  grouping_stacked_form_field_id: Uuid;

  @Expose()
  @Type(() => Date)
  grouping_stacked_custom_from_date: Date;

  @Expose()
  @Type(() => Date)
  grouping_stacked_custom_to_date: Date;

  @Expose()
  @Type(() => AnalyticsRulesListDto)
  charts_component_rules: AnalyticsRulesListDto;

  @Expose()
  sort_by: string;

  @Expose()
  maximum_grouping: number;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
