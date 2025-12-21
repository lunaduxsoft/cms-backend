import { DataSource } from 'typeorm';
import { ChartsAnalyticsComponentEntity } from '../entities/charts-analytics-component.entity';

export interface ChartsDateRangeStrategyInterface {
  resolve(
    component: ChartsAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }>;
}

export interface ChartsComputedData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string[];
    borderColor?: string[];
  }>;
  summary: {
    total: number;
    average: number;
    maximum: number;
    minimum: number;
  };
}

export interface ChartsMeasureStrategyInterface {
  compute(
    tenantConnection: DataSource,
    component: ChartsAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ): Promise<ChartsComputedData>;
}

export interface ChartsGroupingStrategyInterface {
  group(
    tenantConnection: DataSource,
    component: ChartsAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ): Promise<ChartsComputedData>;
}
