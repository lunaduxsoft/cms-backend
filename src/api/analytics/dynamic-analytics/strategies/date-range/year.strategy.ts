import { Injectable } from '@nestjs/common';
import { KPIDateRangeStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Injectable()
export class ThisYearStrategy implements KPIDateRangeStrategyInterface {
  async resolve(
    _: KPIAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }> {
    const now = new Date();

    const from = new Date(now.getFullYear(), 0, 1, 0, 0, 0, 0); // Jan 1st
    const to = new Date(now.getFullYear(), 11, 31, 23, 59, 59, 999); // Dec 31st

    return { from, to };
  }
}
