import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DateRangeFilterResolverService } from '../../services/date-range-resolver.service';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { KPIMetricSubtype } from 'src/constants/enums/analytics.enums';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';
import { KPIMetricStrategyInterface } from 'src/api/analytics/dynamic-analytics-kpi/interfaces/kpi-analytics.interface';
import { AnalyticsRuleEvaluatorService } from 'src/api/analytics/dynamic-analytics-kpi/services/analytics-rule-evaluator.service';

@Injectable()
export class AmountMetricStrategy implements KPIMetricStrategyInterface {
  private readonly logger = new Logger(AmountMetricStrategy.name);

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
      const { kpi_metric_subtype } = component;

      if (!kpi_metric_subtype) {
        throw new BadRequestException(
          'Metric subtype is required for amount KPI',
        );
      }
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

      switch (kpi_metric_subtype) {
        case KPIMetricSubtype.SUM: {
          const result = await query
            .select('SUM(ffs.number_value)', 'value')
            .getRawOne();
          return +result?.value || 0;
        }

        case KPIMetricSubtype.AVERAGE: {
          const result = await query
            .select('AVG(ffs.number_value)', 'value')
            .getRawOne();
          return +result?.value || 0;
        }

        case KPIMetricSubtype.MINIMUM: {
          return query
            .select('MIN(ffs.number_value)', 'value')
            .getRawOne()
            .then((r) => +r.value || 0);
        }

        case KPIMetricSubtype.MAXIMUM: {
          return query
            .select('MAX(ffs.number_value)', 'value')
            .getRawOne()
            .then((r) => +r.value || 0);
        }

        default:
          throw new BadRequestException(
            `Unsupported metric subtype: ${kpi_metric_subtype}`,
          );
      }
    } catch (error) {
      logError('Error computing amount for KPI Analytics', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to compute amount for KPI Analytics',
          );
    }
  }
}
