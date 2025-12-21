import { DataSource } from 'typeorm';
import { CreateKPIAnalyticsComponentDto } from '../dto/create-kpi-component.dto';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { KPIAnalyticsComponentEntity } from '../entities/kpi-analytics-component.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { KPIComponentDto } from '../dto/kpi-component.dto';
import { KPIComponentRulesEntity } from '../entities/kpi-component-rules.entity';
import { KPIAnalyticsComponentDto } from '../dto/kpi-analytics-component.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { DateRangeStrategyFactory } from '../../dynamic-analytics/strategies/date-range/date-range-strategy.factory';
import { MetricStrategyFactory } from '../../dynamic-analytics/strategies/metric/metric-startegy.factory';
import { AnalyticsDurationType } from 'src/constants/enums/analytics.enums';
import { AnalyticsComponentEntity } from '../../dynamic-analytics/entities/analytics-component.entity';

@Injectable()
export class KPIAnalyticsService {
  private readonly logger = new Logger(KPIAnalyticsService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly dateStrategyFactory: DateRangeStrategyFactory,
    private readonly metricStrategyFactory: MetricStrategyFactory,
  ) {}

  async createKPIComponent(
    tenantConnection: DataSource,
    createKpiComponent: CreateKPIAnalyticsComponentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const kpiRepository = queryRunner.manager.getRepository(
        KPIAnalyticsComponentEntity,
      );

      const kpiComponentRulesRepository = queryRunner.manager.getRepository(
        KPIComponentRulesEntity,
      );

      const analyticsComponentRepository = queryRunner.manager.getRepository(
        AnalyticsComponentEntity,
      );

      const { rules, ...restKpiComponentData } = createKpiComponent.component;
      const kpiComponentResult = await kpiRepository.insert({
        ...restKpiComponentData,
        created: { id: user.id },
      });

      if (rules && rules !== undefined) {
        const ruleEntities = rules.map((rule) => ({
          kpi_component_id: kpiComponentResult.identifiers[0].id,
          sequence_order: rule.sequence_order,
          logical_operator: rule.logical_operator,
          rule_type: rule.rule_type,
          form_type_id: rule.form_type_id ?? null,
          form_id: rule.form_id ?? null,
          column_name: rule.column_name ?? null,
          form_field_id: rule.form_field_id ?? null,
          column_id: rule.column_id ?? null,
          operator: rule.operator,
          values: rule.values,
        }));

        await kpiComponentRulesRepository.insert(ruleEntities);
      }

      await await analyticsComponentRepository.insert({
        kpi_component_id: kpiComponentResult.identifiers[0].id,
        component_type: createKpiComponent.component_type,
        sequence_order: createKpiComponent.sequence_order,
      });

      await queryRunner.commitTransaction();

      return {
        message: 'Analytics KPI Component created successfully',
      };
    } catch (error) {
      logError('Error creating KPI Component', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw new InternalServerErrorException('Failed to create KPI Component');
    } finally {
      await queryRunner.release();
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const kpiComponent = await this.fetchKpiComponent(tenantConnection, id);

      return {
        data: plainToInstance(KPIComponentDto, kpiComponent, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error Fetching Kpi Component with ID ${id}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Kpi Component');
    }
  }

  async fetchKpiComponent(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<KPIAnalyticsComponentEntity> {
    try {
      const kpiRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        KPIAnalyticsComponentEntity,
      );

      const kpiComponent = await kpiRepository
        .createQueryBuilder('kpiComponent')
        .leftJoinAndSelect(
          'kpiComponent.analytics_component',
          'analytics_component',
        )
        .leftJoinAndSelect(
          'kpiComponent.kpi_component_rules',
          'kpi_component_rules',
        )
        .select([
          'kpiComponent.id',
          'kpiComponent.graph_type',
          'kpiComponent.name',
          'kpiComponent.kpi_metric',
          'kpiComponent.kpi_metric_subtype',
          'kpiComponent.duration_type',
          'kpiComponent.duration_column_name',
          'kpiComponent.duration_form_field_id',
          'kpiComponent.duration_custom_from_date',
          'kpiComponent.duration_custom_to_date',
          'kpiComponent.compare_type',
          'kpiComponent.compare_from_date',
          'kpiComponent.compare_to_date',
          'kpiComponent.compare_objective',
          'kpi_component_rules.sequence_order',
          'kpi_component_rules.rule_type',
          'kpi_component_rules.logical_operator',
          'kpi_component_rules.form_type_id',
          'kpi_component_rules.form_id',
          'kpi_component_rules.column_name',
          'kpi_component_rules.column_id',
          'kpi_component_rules.operator',
          'kpi_component_rules.values',
          'analytics_component.id',
          'analytics_component.sequence_order',
        ])
        .where('kpiComponent.id = :id', { id })
        .getOne();

      if (!kpiComponent) {
        throw new NotFoundException('Kpi Component does not exist');
      }

      return kpiComponent;
    } catch (error) {
      logError('Error fetching KPI Component', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch KPI Component');
    }
  }

  async computeKpiAnalytics(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const kpiComponent = await this.fetchKpiComponent(tenantConnection, id);

      const dateStrategy = this.dateStrategyFactory.get(
        kpiComponent.duration_type as AnalyticsDurationType,
      );

      const dateRange = await dateStrategy.resolve(kpiComponent);

      const metricStrategy = this.metricStrategyFactory.get(kpiComponent);

      const computedValue = await metricStrategy.compute(
        tenantConnection,
        kpiComponent,
        dateRange,
      );

      const kpiAnalytics: KPIAnalyticsComponentDto = {
        id: kpiComponent.id,
        analytics_id: kpiComponent.analytics_component.id,
        analytics_sequence_order:
          kpiComponent.analytics_component.sequence_order,
        graph_type: kpiComponent.graph_type,
        name: kpiComponent.name,
        kpi_metric: kpiComponent.kpi_metric,
        kpi_metric_subtype: kpiComponent.kpi_metric_subtype,
        duration_type: kpiComponent.duration_type,
        compare_type: kpiComponent.compare_type,
        compare_objective: kpiComponent.compare_objective,
        computed_kpi_value: computedValue,
      };

      // console.log('computedValue :', computedValue);
      return { data: kpiAnalytics };
    } catch (error) {
      logError('Error computing KPI Analytics', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to compute KPI Analytics');
    }
  }
}
