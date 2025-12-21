import { Injectable } from '@nestjs/common';
import { KPIDateRangeStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Injectable()
export class ThisWeekStrategy implements KPIDateRangeStrategyInterface {
  async resolve(
    _: KPIAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }> {
    const now = new Date();
    const day = now.getDay(); // 0 (Sunday) - 6 (Saturday)
    const diffToMonday = (day + 6) % 7; // Convert Sunday to 6, Monday to 0, etc.

    const from = new Date(now);
    from.setDate(now.getDate() - diffToMonday);
    from.setHours(0, 0, 0, 0);

    const to = new Date(from);
    to.setDate(from.getDate() + 6);
    to.setHours(23, 59, 59, 999);

    return { from, to };
  }
}
