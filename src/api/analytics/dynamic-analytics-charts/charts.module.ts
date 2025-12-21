import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ChartsAnalyticsService } from './services/charts-analytics.service';
import { ChartsAnalyticsController } from './charts-analytics.controller';
import { DynamicAnalyticsModule } from '../dynamic-analytics/dynamic-analytics.module';
import { ChartsRuleEvaluatorService } from './services/charts-rule-evaluator.service';
import { ChartsDateRangeFilterResolverService } from './services/charts-date-range-resolver.service';
import { ChartsDataHelperService } from './services/charts-data-helper.service';
import { ChartsCountDataStrategy } from './strategies/count-data.strategy';
import { ChartsAmountDataStrategy } from './strategies/amount-data.strategy';
@Module({
  imports: [TenantModule, DynamicAnalyticsModule],
  providers: [
    ChartsAnalyticsService,
    ChartsRuleEvaluatorService,
    ChartsDateRangeFilterResolverService,
    ChartsDataHelperService,
    ChartsCountDataStrategy,
    ChartsAmountDataStrategy,
  ],
  controllers: [ChartsAnalyticsController],
  exports: [
    ChartsRuleEvaluatorService,
    ChartsDateRangeFilterResolverService,
    ChartsDataHelperService,
    ChartsCountDataStrategy,
    ChartsAmountDataStrategy,
  ],
})
export class ChartsAnalyticsModule {}
