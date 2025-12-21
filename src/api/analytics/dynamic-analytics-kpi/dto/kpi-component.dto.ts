import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { AnalyticsRulesListDto } from '../../dynamic-analytics/dto/analytics-rules-list.dto';

export class KPIComponentDto {
  @Expose()
  id: Uuid;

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
  duration_column_name: string;

  @Expose()
  duration_form_field_id: Uuid;

  @Expose()
  @Type(() => Date)
  duration_custom_from_date: Date;

  @Expose()
  @Type(() => Date)
  duration_custom_to_date: Date;

  @Expose()
  compare_type: string;

  @Expose()
  @Type(() => Date)
  compare_from_date: Date;

  @Expose()
  @Type(() => Date)
  compare_to_date: Date;

  @Expose()
  compare_objective: string;

  @Expose()
  @Type(() => AnalyticsRulesListDto)
  kpi_component_rules: AnalyticsRulesListDto;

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
