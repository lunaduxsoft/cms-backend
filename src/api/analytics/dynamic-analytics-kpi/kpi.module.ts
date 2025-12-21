import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { KPIAnalyticsService } from './services/kpi-analytics.service';
import { KPIAnalyticsController } from './kpi-analytics.controller';
import { AnalyticsRuleEvaluatorService } from './services/analytics-rule-evaluator.service';
import { DynamicAnalyticsModule } from '../dynamic-analytics/dynamic-analytics.module';

@Module({
  imports: [TenantModule, DynamicAnalyticsModule],
  providers: [KPIAnalyticsService, AnalyticsRuleEvaluatorService],
  controllers: [KPIAnalyticsController],
})
export class KPIAnalyticsModule {}
