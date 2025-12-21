import { CountMetricStrategy } from './count.strategy';
import { BadRequestException, Injectable } from '@nestjs/common';
import { AmountMetricStrategy } from './amount.strategy';
import { KPIMetric } from 'src/constants/enums/analytics.enums';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Injectable()
export class MetricStrategyFactory {
  constructor(
    private readonly countStrategy: CountMetricStrategy,
    private readonly amountStrategy: AmountMetricStrategy,
  ) {}

  get(component: KPIAnalyticsComponentEntity) {
    switch (component.kpi_metric) {
      case KPIMetric.COUNT:
        return this.countStrategy;
      case KPIMetric.AMOUNT:
        return this.amountStrategy;
      default:
        throw new BadRequestException(`Unsupported metric type`);
    }
  }
}
