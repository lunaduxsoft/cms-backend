import { Injectable } from '@nestjs/common';
import { KPIDateRangeStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Injectable()
export class TodayStrategy implements KPIDateRangeStrategyInterface {
  async resolve(
    _: KPIAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }> {
    const now = new Date();
    const from = new Date(now.setHours(0, 0, 0, 0));
    const to = new Date(now.setHours(23, 59, 59, 999));
    return { from, to };
  }
}
