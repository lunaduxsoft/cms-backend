import { Type } from 'class-transformer';
import {
  IsArray,
  IsDate,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import {
  KPIGraphType,
  KPIMetric,
  KPIMetricSubtype,
  AnalyticsDurationType,
  AnalyticsCompareToType,
  CompareObjectiveType,
  AnalyticsComponentType,
} from 'src/constants/enums/analytics.enums';
import { AnalyticsRulesDto } from '../../dynamic-analytics/dto/analytics-rules.dto';

class CreateKpiComponentDto {
  @IsNotEmpty()
  @IsEnum(KPIGraphType)
  graph_type: KPIGraphType;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsEnum(KPIMetric)
  kpi_metric: KPIMetric;

  @IsOptional()
  @IsEnum(KPIMetricSubtype)
  kpi_metric_subtype?: KPIMetricSubtype;

  @IsNotEmpty()
  @IsEnum(AnalyticsDurationType)
  duration_type: AnalyticsDurationType;

  @IsOptional()
  @IsString()
  duration_column_name: string;

  @IsOptional()
  @IsUUID('4')
  duration_form_field_id: Uuid;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  duration_custom_from_date?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  duration_custom_to_date?: Date;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnalyticsRulesDto)
  rules: AnalyticsRulesDto[];

  @IsOptional()
  @IsEnum(AnalyticsCompareToType)
  compare_type: AnalyticsCompareToType;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  compare_from_date: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  compare_to_date: Date;

  @IsOptional()
  @IsEnum(CompareObjectiveType)
  compare_objective: CompareObjectiveType;
}

export class CreateKPIAnalyticsComponentDto {
  @IsNotEmpty()
  @IsEnum(AnalyticsComponentType)
  component_type: AnalyticsComponentType;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  sequence_order: number;

  @IsNotEmpty()
  @ValidateNested()
  @Type(() => CreateKpiComponentDto)
  component: CreateKpiComponentDto;
}
