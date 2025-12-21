import { DataSource } from 'typeorm';
import { KPIAnalyticsComponentEntity } from '../entities/kpi-analytics-component.entity';

export interface KPIDateRangeStrategyInterface {
  resolve(
    component: KPIAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }>;
}

export interface KPIMetricStrategyInterface {
  compute(
    tenantConnection: DataSource,
    component: KPIAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ): Promise<number>;
}

// export interface KPIComparisonEvaluatorInterface {
//   compare(
//     baseValue: number,
//     component: KPIAnalyticsComponentEntity,
//   ): Promise<ComparisonResultDto>;
// }
