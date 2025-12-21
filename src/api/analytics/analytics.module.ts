import { Module } from '@nestjs/common';
import { DynamicAnalyticsModule } from './dynamic-analytics/dynamic-analytics.module';
import { KPIAnalyticsModule } from './dynamic-analytics-kpi/kpi.module';
import { ChartsAnalyticsModule } from './dynamic-analytics-charts/charts.module';
import { StaticAnalyticsModule } from '../case-management/static-analytics/static-analytics.module';

@Module({
  imports: [DynamicAnalyticsModule, KPIAnalyticsModule, ChartsAnalyticsModule],
})
export class AnalyticsModule {}
