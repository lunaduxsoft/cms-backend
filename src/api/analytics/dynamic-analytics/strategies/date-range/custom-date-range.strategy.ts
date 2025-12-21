import { BadRequestException, Injectable } from '@nestjs/common';
import { KPIDateRangeStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Injectable()
export class CustomDateRangeStrategy implements KPIDateRangeStrategyInterface {
  async resolve(
    component: KPIAnalyticsComponentEntity,
  ): Promise<{ from: Date; to: Date }> {
    if (
      !component.duration_custom_from_date ||
      !component.duration_custom_to_date
    ) {
      throw new BadRequestException('Custom date range not provided');
    }

    return {
      from: component.duration_custom_from_date,
      to: component.duration_custom_to_date,
    };
  }
}
