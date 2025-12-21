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
  ChartsGraphType,
  ChartsMeasure,
  ChartsMeasureSubtype,
  AnalyticsGroupingType,
  AnalyticsSortByType,
  AnalyticsComponentType,
  AnalyticsGroupingColumnType,
} from 'src/constants/enums/analytics.enums';
import { AnalyticsRulesDto } from '../../dynamic-analytics/dto/analytics-rules.dto';

class CreateChartsComponentDto {
  @IsNotEmpty()
  @IsEnum(ChartsGraphType)
  graph_type: ChartsGraphType;

  @IsNotEmpty()
  @IsString()
  name: string;

  @IsNotEmpty()
  @IsEnum(ChartsMeasure)
  charts_measure: ChartsMeasure;

  @IsOptional()
  @IsEnum(ChartsMeasureSubtype)
  charts_measure_subtype?: ChartsMeasureSubtype;

  @IsOptional()
  @IsEnum(AnalyticsGroupingType)
  grouping_type?: AnalyticsGroupingType;

  @IsOptional()
  @IsString()
  grouping_column_name: string;

  @IsOptional()
  @IsString()
  grouping_column_id?: string;

  @IsOptional()
  @IsEnum(AnalyticsGroupingColumnType)
  grouping_column_type?: AnalyticsGroupingColumnType;

  @IsOptional()
  @IsUUID('4')
  grouping_form_field_id: Uuid;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  grouping_custom_from_date?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  grouping_custom_to_date?: Date;

  @IsOptional()
  @IsEnum(AnalyticsGroupingType)
  grouping_stacked_type?: AnalyticsGroupingType;

  @IsOptional()
  @IsString()
  grouping_stacked_column_name?: string;

  @IsOptional()
  @IsString()
  grouping_stacked_column_id?: string;

  @IsOptional()
  @IsEnum(AnalyticsGroupingColumnType)
  grouping_stacked_column_type?: AnalyticsGroupingColumnType;

  @IsOptional()
  @IsUUID('4')
  grouping_stacked_form_field_id?: Uuid;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  grouping_stacked_custom_from_date?: Date;

  @IsOptional()
  @IsDate()
  @Type(() => Date)
  grouping_stacked_custom_to_date?: Date;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnalyticsRulesDto)
  rules: AnalyticsRulesDto[];

  @IsOptional()
  @IsEnum(AnalyticsSortByType)
  sort_by?: AnalyticsSortByType;

  @IsNotEmpty()
  @IsNumber()
  maximum_grouping: number;
}

export class CreateChartsAnalyticsComponentDto {
  @IsNotEmpty()
  @IsEnum(AnalyticsComponentType)
  component_type: AnalyticsComponentType;

  @IsNotEmpty()
  @IsNumber()
  @IsPositive()
  sequence_order: number;

  @IsNotEmpty()
  @ValidateNested()
  @Type(() => CreateChartsComponentDto)
  component: CreateChartsComponentDto;
}
