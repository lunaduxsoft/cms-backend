import { Module } from '@nestjs/common';
import { DynamicAnalyticsService } from './dynamic-analytics.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { DateRangeFilterResolverService } from './services/date-range-resolver.service';
import { CustomDateRangeStrategy } from './strategies/date-range/custom-date-range.strategy';
import { DateRangeStrategyFactory } from './strategies/date-range/date-range-strategy.factory';
import { ThisMonthStrategy } from './strategies/date-range/month.strategy';
import { TodayStrategy } from './strategies/date-range/today.strategy';
import { ThisWeekStrategy } from './strategies/date-range/week.strategy';
import { ThisYearStrategy } from './strategies/date-range/year.strategy';
import { AmountMetricStrategy } from './strategies/metric/amount.strategy';
import { CountMetricStrategy } from './strategies/metric/count.strategy';
import { MetricStrategyFactory } from './strategies/metric/metric-startegy.factory';
import { DynamicAnalyticsController } from './dynamic-analytics.controller';
import { AnalyticsRuleEvaluatorService } from '../dynamic-analytics-kpi/services/analytics-rule-evaluator.service';

@Module({
  imports: [TenantModule],
  providers: [
    DynamicAnalyticsService,
    DateRangeStrategyFactory,
    MetricStrategyFactory,
    CustomDateRangeStrategy,
    ThisMonthStrategy,
    TodayStrategy,
    ThisWeekStrategy,
    ThisYearStrategy,
    CountMetricStrategy,
    AmountMetricStrategy,
    DateRangeFilterResolverService,
    AnalyticsRuleEvaluatorService,
  ],
  controllers: [DynamicAnalyticsController],
  exports: [
    DynamicAnalyticsService,
    DateRangeStrategyFactory,
    MetricStrategyFactory,
    CustomDateRangeStrategy,
    ThisMonthStrategy,
    TodayStrategy,
    ThisWeekStrategy,
    ThisYearStrategy,
    CountMetricStrategy,
    AmountMetricStrategy,
    DateRangeFilterResolverService,
    AnalyticsRuleEvaluatorService,
  ],
})
export class DynamicAnalyticsModule {}
