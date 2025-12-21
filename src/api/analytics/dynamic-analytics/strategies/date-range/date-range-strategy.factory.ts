import { BadRequestException, Injectable } from '@nestjs/common';
import { CustomDateRangeStrategy } from './custom-date-range.strategy';
import { TodayStrategy } from './today.strategy';
import { ThisMonthStrategy } from './month.strategy';
import { ThisWeekStrategy } from './week.strategy';
import { ThisYearStrategy } from './year.strategy';
import { KPIDateRangeStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { AnalyticsDurationType } from 'src/constants/enums/analytics.enums';

@Injectable()
export class DateRangeStrategyFactory {
  constructor(
    private readonly custom: CustomDateRangeStrategy,
    private readonly today: TodayStrategy,
    private readonly thisWeek: ThisWeekStrategy,
    private readonly thisMonth: ThisMonthStrategy,
    private readonly thisYear: ThisYearStrategy,
  ) {}

  get(type: AnalyticsDurationType): KPIDateRangeStrategyInterface {
    switch (type) {
      case AnalyticsDurationType.CUSTOM:
        return this.custom;
      case AnalyticsDurationType.TODAY:
        return this.today;
      case AnalyticsDurationType.THIS_WEEK:
        return this.thisWeek;
      case AnalyticsDurationType.THIS_MONTH:
        return this.thisMonth;
      case AnalyticsDurationType.THIS_YEAR:
        return this.thisYear;
      default:
        throw new BadRequestException(`Unsupported duration type: ${type}`);
    }
  }
}