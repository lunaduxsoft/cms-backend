import { DataSource } from 'typeorm';
import { CreateChartsAnalyticsComponentDto } from '../dto/create-charts-component.dto';
import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ChartsAnalyticsComponentEntity } from '../entities/charts-analytics-component.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { ChartsComponentDto } from '../dto/charts-component.dto';
import { ChartsComponentRulesEntity } from '../entities/charts-component-rules.entity';
import { ChartsAnalyticsComponentDto } from '../dto/charts-analytics-component.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ChartsCountDataStrategy } from '../strategies/count-data.strategy';
import { ChartsDataHelperService } from './charts-data-helper.service';
import { ChartsRuleEvaluatorService } from './charts-rule-evaluator.service';
import { ChartsAmountDataStrategy } from '../strategies/amount-data.strategy';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { AnalyticsComponentEntity } from '../../dynamic-analytics/entities/analytics-component.entity';
@Injectable()
export class ChartsAnalyticsService {
  private readonly logger = new Logger(ChartsAnalyticsService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly chartsDataHelper: ChartsDataHelperService,
    private readonly chartsRuleEvaluator: ChartsRuleEvaluatorService,
  ) {}

  async create(
    tenantConnection: DataSource,
    createChartsComponent: CreateChartsAnalyticsComponentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const chartsRepository = queryRunner.manager.getRepository(
        ChartsAnalyticsComponentEntity,
      );

      const chartsComponentRulesRepository = queryRunner.manager.getRepository(
        ChartsComponentRulesEntity,
      );

      const analyticsComponentRepository = queryRunner.manager.getRepository(
        AnalyticsComponentEntity,
      );

      const { rules, ...restChartsComponentData } =
        createChartsComponent.component;
      const chartsComponentResult = await chartsRepository.insert({
        ...restChartsComponentData,
        created: { id: user.id },
      });

      if (rules && rules !== undefined) {
        const ruleEntities = rules.map((rule) => ({
          charts_component_id: chartsComponentResult.identifiers[0].id,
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

        await chartsComponentRulesRepository.insert(ruleEntities);
      }

      await analyticsComponentRepository.insert({
        chart_component_id: chartsComponentResult.identifiers[0].id,
        component_type: createChartsComponent.component_type,
        sequence_order: createChartsComponent.sequence_order,
      });

      await queryRunner.commitTransaction();

      return {
        message: 'Analytics Charts Component created successfully',
      };
    } catch (error) {
      logError('Error creating Charts Component', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw new InternalServerErrorException(
        'Failed to create Charts Component',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const chartsComponent = await this.fetchChartsComponent(
        tenantConnection,
        id,
      );

      let formTypeId: Uuid | undefined;
      let formId: Uuid | undefined;

      if (
        chartsComponent.grouping_form_field_id &&
        chartsComponent.grouping_form_field?.page?.form
      ) {
        formId = chartsComponent.grouping_form_field.page.form.id;
        formTypeId =
          chartsComponent.grouping_form_field.page.form.form_types?.[0]?.id;
      } else if (
        chartsComponent.grouping_stacked_form_field_id &&
        chartsComponent.grouping_stacked_form_field?.page?.form
      ) {
        formId = chartsComponent.grouping_stacked_form_field.page.form.id;
        formTypeId =
          chartsComponent.grouping_stacked_form_field.page.form.form_types?.[0]
            ?.id;
      }

      const chartsComponentData = {
        ...chartsComponent,
        form_type_id: formTypeId,
        form_id: formId,
      };

      return {
        data: plainToInstance(ChartsComponentDto, chartsComponentData, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error Fetching Charts Component with ID ${id}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Charts Component',
          );
    }
  }

  async fetchChartsComponent(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<ChartsAnalyticsComponentEntity> {
    try {
      const chartsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ChartsAnalyticsComponentEntity,
      );

      const chartsComponent = await chartsRepository
        .createQueryBuilder('chartsComponent')
        .leftJoinAndSelect(
          'chartsComponent.analytics_component',
          'analytics_component',
        )
        .leftJoinAndSelect(
          'chartsComponent.charts_component_rules',
          'charts_component_rules',
        )
        .leftJoinAndSelect(
          'chartsComponent.grouping_form_field',
          'grouping_form_field',
        )
        .leftJoinAndSelect('grouping_form_field.page', 'grouping_page')
        .leftJoinAndSelect('grouping_page.form', 'grouping_form')
        .leftJoinAndSelect('grouping_form.form_types', 'grouping_form_types')
        .leftJoinAndSelect(
          'chartsComponent.grouping_stacked_form_field',
          'grouping_stacked_form_field',
        )
        .leftJoinAndSelect(
          'grouping_stacked_form_field.page',
          'grouping_stacked_page',
        )
        .leftJoinAndSelect(
          'grouping_stacked_page.form',
          'grouping_stacked_form',
        )
        .leftJoinAndSelect(
          'grouping_stacked_form.form_types',
          'grouping_stacked_form_types',
        )
        .select([
          'chartsComponent.id',
          'chartsComponent.graph_type',
          'chartsComponent.name',
          'chartsComponent.charts_measure',
          'chartsComponent.charts_measure_subtype',
          'chartsComponent.grouping_type',
          'chartsComponent.grouping_column_name',
          'chartsComponent.grouping_column_id',
          'chartsComponent.grouping_column_type',
          'chartsComponent.grouping_form_field_id',
          'chartsComponent.grouping_custom_from_date',
          'chartsComponent.grouping_custom_to_date',
          'chartsComponent.grouping_stacked_type',
          'chartsComponent.grouping_stacked_column_name',
          'chartsComponent.grouping_stacked_column_id',
          'chartsComponent.grouping_stacked_column_type',
          'chartsComponent.grouping_stacked_form_field_id',
          'chartsComponent.grouping_stacked_custom_from_date',
          'chartsComponent.grouping_stacked_custom_to_date',
          'chartsComponent.sort_by',
          'chartsComponent.maximum_grouping',
          'chartsComponent.criteria_pattern',
          'charts_component_rules.sequence_order',
          'charts_component_rules.rule_type',
          'charts_component_rules.logical_operator',
          'charts_component_rules.form_type_id',
          'charts_component_rules.form_id',
          'charts_component_rules.column_name',
          'charts_component_rules.column_id',
          'charts_component_rules.operator',
          'charts_component_rules.values',
          'analytics_component.id',
          'analytics_component.sequence_order',
          'grouping_form_field.id',
          'grouping_page.id',
          'grouping_form.id',
          'grouping_form_types.id',
          'grouping_stacked_form_field.id',
          'grouping_stacked_page.id',
          'grouping_stacked_form.id',
          'grouping_stacked_form_types.id',
        ])
        .where('chartsComponent.id = :id', { id })
        .getOne();

      if (!chartsComponent) {
        throw new NotFoundException('Charts Component does not exist');
      }

      return chartsComponent;
    } catch (error) {
      logError('Error fetching Charts Component', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Charts Component',
      );
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateChartsComponent: CreateChartsAnalyticsComponentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const chartsRepository = queryRunner.manager.getRepository(
        ChartsAnalyticsComponentEntity,
      );

      const chartsComponentRulesRepository = queryRunner.manager.getRepository(
        ChartsComponentRulesEntity,
      );

      const analyticsComponentRepository = queryRunner.manager.getRepository(
        AnalyticsComponentEntity,
      );

      const existingChartsComponent = await chartsRepository.findOne({
        where: { id },
      });

      if (!existingChartsComponent) {
        throw new NotFoundException('Charts Component not found');
      }

      const { rules, ...restChartsComponentData } =
        updateChartsComponent.component;

      await chartsRepository.update(id, {
        ...restChartsComponentData,
        updated: { id: user.id },
      });

      await analyticsComponentRepository.update(
        { chart_component_id: id },
        {
          component_type: updateChartsComponent.component_type,
          sequence_order: updateChartsComponent.sequence_order,
        },
      );

      await chartsComponentRulesRepository.delete({
        charts_component_id: id,
      });

      if (rules && rules.length > 0) {
        const chartComponentRules = rules.map((rule, index) =>
          chartsComponentRulesRepository.create({
            charts_component_id: id,
            sequence_order: index + 1,
            logical_operator: rule.logical_operator,
            rule_type: rule.rule_type,
            column_name: rule.column_name,
            form_type_id: rule.form_type_id,
            form_id: rule.form_id,
            form_field_id: rule.form_field_id,
            column_id: rule.column_id,
            operator: rule.operator,
            values: rule.values,
          }),
        );

        await chartsComponentRulesRepository.save(chartComponentRules);
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Analytics Charts Component updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof HttpException) {
        throw error;
      }
      logError('Error updating Charts Component', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to update Charts Component',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async delete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const chartsRepository = queryRunner.manager.getRepository(
        ChartsAnalyticsComponentEntity,
      );

      const analyticsComponentRepository = queryRunner.manager.getRepository(
        AnalyticsComponentEntity,
      );

      // Check if charts component exists
      const existingChartsComponent = await chartsRepository.findOne({
        where: { id },
      });

      if (!existingChartsComponent) {
        throw new NotFoundException('Charts Component not found');
      }

      await analyticsComponentRepository.delete({
        chart_component_id: id,
      });

      await queryRunner.commitTransaction();

      return {
        message: 'Charts Component deleted successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (error instanceof HttpException) {
        throw error;
      }
      logError('Error deleting Charts Component', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to delete Charts Component',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async computeChartsAnalytics(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<{ data: ChartsAnalyticsComponentDto }> {
    try {
      const chartsComponent = await this.fetchChartsComponent(
        tenantConnection,
        id,
      );

      let computedChartsData:
        | Array<{ label: string; value: string }>
        | {
            labels: string[];
            datasets: Array<{
              label: string;
              data: number[];
              stack_data: Record<string, number>;
            }>;
          }
        | {
            column_name: string;
            measure_type: string;
            rows: Array<{ label: string; value: string }>;
            total: string;
          } = [];

      const isStacked = this.chartsDataHelper.isStackedChart(
        chartsComponent.graph_type,
      );

      if (chartsComponent.charts_measure === 'COUNT') {
        const countStrategy = new ChartsCountDataStrategy(
          this.repositoryProvider,
          this.chartsDataHelper,
          this.chartsRuleEvaluator,
        );

        const results = await countStrategy.computeCountData(
          tenantConnection,
          chartsComponent,
        );

        if (isStacked) {
          // For stacked charts, we need to get the raw stacked data from the strategy
          const countStrategy = new ChartsCountDataStrategy(
            this.repositoryProvider,
            this.chartsDataHelper,
            this.chartsRuleEvaluator,
          );
          const stackedResults = await countStrategy.applyStackedGrouping(
            countStrategy.buildBaseQuery(tenantConnection),
            chartsComponent,
          );
          computedChartsData = this.chartsDataHelper.formatStackedChartsData(
            stackedResults as Array<{
              primary_label: string;
              stack_label: string;
              value: number;
            }>,
            null,
            chartsComponent.maximum_grouping,
          );
        } else {
          computedChartsData = results;
        }
      } else if (chartsComponent.charts_measure === 'AMOUNT') {
        const amountStrategy = new ChartsAmountDataStrategy(
          this.repositoryProvider,
          this.chartsDataHelper,
          this.chartsRuleEvaluator,
        );

        const results = await amountStrategy.computeAmountData(
          tenantConnection,
          chartsComponent,
        );

        if (isStacked) {
          // For stacked charts, we need to get the raw stacked data from the strategy
          const amountStrategy = new ChartsAmountDataStrategy(
            this.repositoryProvider,
            this.chartsDataHelper,
            this.chartsRuleEvaluator,
          );
          const stackedResults = await amountStrategy.applyStackedGrouping(
            amountStrategy.buildBaseQuery(tenantConnection),
            chartsComponent,
          );
          computedChartsData = this.chartsDataHelper.formatStackedChartsData(
            stackedResults as Array<{
              primary_label: string;
              stack_label: string;
              value: number;
            }>,
            chartsComponent.charts_measure_subtype,
            chartsComponent.maximum_grouping,
          );
        } else {
          computedChartsData = results;
        }
      }

      if (chartsComponent.graph_type === 'TABLE') {
        const columnName = await this.getColumnName(
          tenantConnection,
          chartsComponent.grouping_column_name,
          chartsComponent.grouping_form_field_id,
        );

        computedChartsData = this.chartsDataHelper.formatTableData(
          computedChartsData as Array<{ label: string; value: string }>,
          columnName,
          chartsComponent.charts_measure,
        );
      }

      const chartsAnalytics: ChartsAnalyticsComponentDto = {
        id: chartsComponent.id,
        analytics_id: chartsComponent.analytics_component.id,
        analytics_sequence_order:
          chartsComponent.analytics_component.sequence_order,
        graph_type: chartsComponent.graph_type,
        name: chartsComponent.name,
        charts_measure: chartsComponent.charts_measure,
        charts_measure_subtype: chartsComponent.charts_measure_subtype,
        grouping_type: chartsComponent.grouping_type,
        grouping_column_name: chartsComponent.grouping_column_name,
        grouping_column_id: chartsComponent.grouping_column_id,
        grouping_column_type: chartsComponent.grouping_column_type,
        grouping_form_field_id: chartsComponent.grouping_form_field_id,
        grouping_custom_from_date: chartsComponent.grouping_custom_from_date,
        grouping_custom_to_date: chartsComponent.grouping_custom_to_date,
        grouping_stacked_type: chartsComponent.grouping_stacked_type,
        grouping_stacked_column_name:
          chartsComponent.grouping_stacked_column_name,
        grouping_stacked_column_id: chartsComponent.grouping_stacked_column_id,
        grouping_stacked_column_type:
          chartsComponent.grouping_stacked_column_type,
        grouping_stacked_form_field_id:
          chartsComponent.grouping_stacked_form_field_id,
        grouping_stacked_custom_from_date:
          chartsComponent.grouping_stacked_custom_from_date,
        grouping_stacked_custom_to_date:
          chartsComponent.grouping_stacked_custom_to_date,
        computed_charts_data: computedChartsData,
      };

      return { data: chartsAnalytics };
    } catch (error) {
      logError('Error computing Charts Analytics', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to compute Charts Analytics',
          );
    }
  }

  private async getColumnName(
    tenantConnection: DataSource,
    groupingColumnName: string | null,
    groupingFormFieldId: string | null,
  ): Promise<string> {
    if (groupingColumnName) {
      // Use the helper method for column names
      return this.chartsDataHelper.getColumnNameForTable(groupingColumnName);
    }

    if (groupingFormFieldId) {
      try {
        // Fetch form field name from database
        const formFieldRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldEntity,
        );

        const formField = await formFieldRepository
          .createQueryBuilder('formField')
          .select(['formField.name'])
          .where('formField.id = :id', { id: groupingFormFieldId })
          .getOne();

        return formField?.name || 'Form Field';
      } catch (error) {
        this.logger.warn(
          `Failed to fetch form field name for ID: ${groupingFormFieldId}`,
          error,
        );
        return 'Form Field';
      }
    }

    return 'Group';
  }
}
