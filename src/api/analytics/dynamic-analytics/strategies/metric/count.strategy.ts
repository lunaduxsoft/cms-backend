import { Between, DataSource } from 'typeorm';
import { KPIMetricStrategyInterface } from '../../../dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DateRangeFilterResolverService } from '../../services/date-range-resolver.service';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';
import { AnalyticsRuleEvaluatorService } from 'src/api/analytics/dynamic-analytics-kpi/services/analytics-rule-evaluator.service';

@Injectable()
export class CountMetricStrategy implements KPIMetricStrategyInterface {
  private readonly logger = new Logger(CountMetricStrategy.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly dateRangeFilter: DateRangeFilterResolverService,
    private readonly analyticsRuleEvaluator: AnalyticsRuleEvaluatorService,
  ) {}

  async compute(
    tenantConnection: DataSource,
    component: KPIAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ): Promise<number> {
    try {
      const caseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseEntity,
      );

      const query = caseRepository
        .createQueryBuilder('case')
        .innerJoin('case.entity_hierarchy_mapping', 'cehm')
        .innerJoin('case.form_submission', 'fs')
        .innerJoin('fs.form_field_submission', 'ffs');
      this.dateRangeFilter.applyDateFilter(query, component, range);

      if (component.kpi_component_rules?.length) {
        const { expression, parameters } =
          this.analyticsRuleEvaluator.evaluateRules(
            component.kpi_component_rules,
          );
        query.andWhere(expression).setParameters(parameters);
      }

      const count = await query.getCount();

      return count;
    } catch (error) {
      logError('Error fetching count for KPI Analytics', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to fetch count for KPI Analytics',
          );
    }
  }
}
