import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { ChartsAnalyticsComponentEntity } from '../entities/charts-analytics-component.entity';
import { ChartsDataHelperService } from '../services/charts-data-helper.service';
import { ChartsRuleEvaluatorService } from '../services/charts-rule-evaluator.service';
import { AnalyticsGroupingType, AnalyticsGroupingColumnType, ChartsMeasureSubtype } from 'src/constants/enums/analytics.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class ChartsAmountDataStrategy {
  private readonly logger = new Logger(ChartsAmountDataStrategy.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly chartsDataHelper: ChartsDataHelperService,
    private readonly chartsRuleEvaluator: ChartsRuleEvaluatorService,
  ) {}

  async computeAmountData(
    tenantConnection: DataSource,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: string }>> {
    try {
      const baseQuery = this.buildBaseQuery(tenantConnection);

      if (component.charts_component_rules?.length) {
        const { expression, parameters } =
          this.chartsRuleEvaluator.evaluateRules(
            component.charts_component_rules,
          );
        baseQuery.andWhere(expression).setParameters(parameters);
      }

      let results = await this.applyGrouping(baseQuery, component);

      if (!this.chartsDataHelper.isStackedChart(component.graph_type)) {
        results = this.chartsDataHelper.applySorting(
          results as Array<{ label: string; value: number }>,
          component.sort_by,
        );
      }

      if (this.chartsDataHelper.isStackedChart(component.graph_type)) {
        // For stacked charts, we need to convert the stacked format to the expected format
        // This is a temporary conversion - the actual formatting will be done in the service
        const stackedResults = results as Array<{
          primary_label: string;
          stack_label: string;
          value: number;
        }>;
        return stackedResults.map((r) => ({
          label: `${r.primary_label} - ${r.stack_label}`,
          value: this.chartsDataHelper.getAmountDisplayLabel(
            component.charts_measure_subtype,
            r.value,
          ),
        }));
      } else {
        return this.chartsDataHelper.formatAmountResultsToChartsData(
          results as Array<{ label: string; value: number }>,
          component.charts_measure_subtype,
          component.maximum_grouping,
        );
      }
    } catch (error) {
      logError('Error computing amount data for charts', this.logger, error);
      throw new InternalServerErrorException('Failed to compute amount data');
    }
  }

  private async applyGrouping(
    query: any,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: number }> | Array<{ 
    primary_label: string; 
    stack_label: string; 
    value: number; 
  }>>  {
    const { 
      grouping_column_name, 
      grouping_column_id,
      grouping_column_type,
      grouping_form_field_id, 
      grouping_type, 
      graph_type 
    } = component;

    if (this.chartsDataHelper.isStackedChart(graph_type)) {
      return this.applyStackedGrouping(query, component);
    }

    if (grouping_form_field_id) {
      return this.groupByFormField(query, grouping_form_field_id, grouping_type, component);
    } else if (grouping_column_name || grouping_column_id) {
      return this.groupByColumn(query, grouping_column_name, grouping_column_id, grouping_column_type, grouping_type, component);
    } else {
      return this.calculateNoGroupingAmount(query, component);
    }
  }

  async applyStackedGrouping(
    query: any,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<
    Array<{
      primary_label: string;
      stack_label: string;
      value: number;
    }>
  > {
    const aggregateFunction = this.getAggregateFunction(
      component.charts_measure_subtype,
    );

    const {
      grouping_column_name,
      grouping_column_id,
      grouping_column_type,
      grouping_form_field_id,
      grouping_type,
      grouping_stacked_column_name,
      grouping_stacked_column_id,
      grouping_stacked_column_type,
      grouping_stacked_form_field_id,
      grouping_stacked_type,
    } = component;

    let primaryGroupField = '';
    let primaryGroupLabel = '';
    if (grouping_form_field_id) {
      if (
        grouping_type &&
        this.chartsDataHelper.isDateGrouping(grouping_type)
      ) {
        primaryGroupField = this.chartsDataHelper.getDateTruncFunction(
          grouping_type,
          'ffs_primary.date_value',
        );
        primaryGroupLabel = primaryGroupField;
      } else {
        primaryGroupField =
          'COALESCE(ffs_primary.text_value, ffs_primary.number_value::text, ffs_primary.date_value::text)';
        primaryGroupLabel = primaryGroupField;
      }
    } else if (grouping_column_name || grouping_column_id) {
      if (grouping_column_type === AnalyticsGroupingColumnType.STATIC && grouping_column_name) {
        if (grouping_type && this.chartsDataHelper.isDateColumn(grouping_column_name)) {
          const selectField = this.chartsDataHelper.getColumnSelectField(grouping_column_name);
          primaryGroupField = this.chartsDataHelper.getDateTruncFunction(
            grouping_type,
            selectField
          );
          primaryGroupLabel = primaryGroupField;
        } else {
          primaryGroupField = this.chartsDataHelper.getColumnSelectField(grouping_column_name);
          primaryGroupLabel = this.chartsDataHelper.getColumnLabelField(grouping_column_name);
        }
      } else if (grouping_column_type === AnalyticsGroupingColumnType.ENTITY_MAPPING && grouping_column_id) {
        primaryGroupField = `entity.${grouping_column_id}`;
        primaryGroupLabel = `entity.name`;
      }
    }

    let stackedGroupField = '';
    let stackedGroupLabel = '';
    if (grouping_stacked_form_field_id) {
      if (
        grouping_stacked_type &&
        this.chartsDataHelper.isDateGrouping(grouping_stacked_type)
      ) {
        stackedGroupField = this.chartsDataHelper.getDateTruncFunction(
          grouping_stacked_type,
          'ffs_stacked.date_value',
        );
        stackedGroupLabel = stackedGroupField;
      } else {
        stackedGroupField =
          'COALESCE(ffs_stacked.text_value, ffs_stacked.number_value::text, ffs_stacked.date_value::text)';
        stackedGroupLabel = stackedGroupField;
      }
    } else if (grouping_stacked_column_name || grouping_stacked_column_id) {
      if (grouping_stacked_column_type === AnalyticsGroupingColumnType.STATIC && grouping_stacked_column_name) {
        if (grouping_stacked_type && this.chartsDataHelper.isDateColumn(grouping_stacked_column_name)) {
          const selectField = this.chartsDataHelper.getColumnSelectField(grouping_stacked_column_name);
          stackedGroupField = this.chartsDataHelper.getDateTruncFunction(
            grouping_stacked_type,
            selectField
          );
          stackedGroupLabel = stackedGroupField;
        } else {
          stackedGroupField = this.chartsDataHelper.getColumnSelectField(grouping_stacked_column_name);
          stackedGroupLabel = this.chartsDataHelper.getColumnLabelField(grouping_stacked_column_name);
        }
      } else if (grouping_stacked_column_type === AnalyticsGroupingColumnType.ENTITY_MAPPING && grouping_stacked_column_id) {
        stackedGroupField = `entity_stacked.${grouping_stacked_column_id}`;
        stackedGroupLabel = `entity_stacked.name`;
      }
    }

    let stackedQuery = query.clone();

    if (grouping_form_field_id) {
      stackedQuery = stackedQuery
        .leftJoin('fs.form_field_submission', 'ffs_primary')
        .andWhere('ffs_primary.form_field_id = :primaryFormFieldId', {
          primaryFormFieldId: grouping_form_field_id,
        });
    } else if (grouping_column_type === AnalyticsGroupingColumnType.ENTITY_MAPPING && grouping_column_id) {
      stackedQuery = stackedQuery
        .leftJoin('cehm.entity', 'entity')
        .andWhere('entity.id = :primaryEntityId', { primaryEntityId: grouping_column_id });
    }

    if (grouping_stacked_form_field_id) {
      stackedQuery = stackedQuery
        .leftJoin('fs.form_field_submission', 'ffs_stacked')
        .andWhere('ffs_stacked.form_field_id = :stackedFormFieldId', {
          stackedFormFieldId: grouping_stacked_form_field_id,
        });
    } else if (grouping_stacked_column_type === AnalyticsGroupingColumnType.ENTITY_MAPPING && grouping_stacked_column_id) {
      stackedQuery = stackedQuery
        .leftJoin('cehm.entity', 'entity_stacked')
        .andWhere('entity_stacked.id = :stackedEntityId', { stackedEntityId: grouping_stacked_column_id });
    }

    const results = await stackedQuery
      .select([
        `${primaryGroupLabel} as primary_label`,
        `${stackedGroupLabel} as stack_label`,
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`,
      ])
      .groupBy(`${primaryGroupField}, ${stackedGroupField}`)
      .orderBy(primaryGroupField, 'ASC')
      .addOrderBy(stackedGroupField, 'ASC')
      .getRawMany();

    return results.map((r) => ({
      primary_label: this.formatStackedLabel(r.primary_label, grouping_type),
      stack_label: this.formatStackedLabel(
        r.stack_label,
        grouping_stacked_type,
      ),
      value: parseFloat(r.value) || 0,
    }));
  }

  private formatStackedLabel(
    value: any,
    groupingType: AnalyticsGroupingType | null,
  ): string {
    if (groupingType && this.chartsDataHelper.isDateGrouping(groupingType)) {
      return this.chartsDataHelper.formatDateLabel(
        new Date(value),
        groupingType,
      );
    }
    return value?.toString() || 'Unknown';
  }
  buildBaseQuery(tenantConnection: DataSource) {
    const caseRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      CaseEntity,
    );

    return caseRepository
    .createQueryBuilder('case')
    .leftJoin('case.entity_hierarchy_mapping', 'cehm')
    .leftJoin('case.case_form_type_mapping', 'cftm')
    .leftJoin('cftm.case_form_mapping', 'cfm')
    .leftJoin('cfm.form_submission', 'fs')
    .leftJoin('fs.form_field_submission', 'ffs')
    .leftJoin('ffs.form_field', 'ff')
    .leftJoin('case.product_type', 'product_type')
    .leftJoin('case.incident_categorization', 'incident_categorization')
    .leftJoin('case.case_status', 'case_status')
    .leftJoin('case.case_sub_status', 'case_sub_status')
    .leftJoin('case.created', 'created')
    .leftJoin('case.case_assignment', 'case_assignment')
    .leftJoin('case_assignment.assigned_group', 'assigned_group')
    .leftJoin('cehm.level_hierarchy', 'lh')
    .leftJoin('cehm.entity', 'entity');
    }



  private async calculateNoGroupingAmount(
    query: any,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: number }>> {
    const aggregateFunction = this.getAggregateFunction(
      component.charts_measure_subtype,
    );

    const result = await query
      .select(`${aggregateFunction}(COALESCE(ffs.number_value, 0)) as total`)
      .getRawOne();

    return [
      {
        label: 'Total',
        value: parseFloat(result.total) || 0,
      },
    ];
  }

  private async groupByFormField(
    query: any,
    formFieldId: string,
    groupingType: AnalyticsGroupingType | null,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: number }>> {
    const formFieldQuery = query
      .clone()
      .andWhere('ffs.form_field_id = :formFieldId', { formFieldId });

    const aggregateFunction = this.getAggregateFunction(
      component.charts_measure_subtype,
    );

    if (groupingType && this.chartsDataHelper.isDateGrouping(groupingType)) {
      return this.groupByDateFormField(
        formFieldQuery,
        groupingType,
        aggregateFunction,
      );
    } else {
      return this.groupByValueFormField(formFieldQuery, aggregateFunction);
    }
  }

  private async groupByColumn(
    query: any,
    columnName: string | null,
    columnId: string | null,
    columnType: AnalyticsGroupingColumnType | null,
    groupingType: AnalyticsGroupingType | null,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: number }>> {
    const aggregateFunction = this.getAggregateFunction(component.charts_measure_subtype);
    
    switch (columnType) {
      case AnalyticsGroupingColumnType.STATIC:
        return this.groupByStaticColumn(query, columnName, groupingType, aggregateFunction);
      case AnalyticsGroupingColumnType.FORMFIELD:
        // This should not be called for form fields - use groupByFormField instead
        return this.calculateNoGroupingAmount(query, component);
      case AnalyticsGroupingColumnType.ENTITY_MAPPING:
        return this.groupByEntityMappingColumn(query, columnId, groupingType, aggregateFunction);
      default:
        return this.groupByStaticColumn(query, columnName, groupingType, aggregateFunction);
    }
  }

  private async groupByStaticColumn(
    query: any,
    columnName: string | null,
    groupingType: AnalyticsGroupingType | null,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    if (!columnName) {
      return this.calculateNoGroupingAmount(query, { charts_measure_subtype: null } as any);
    }

    if (
      groupingType &&
      this.chartsDataHelper.isDateGrouping(groupingType) &&
      this.chartsDataHelper.isDateColumn(columnName)
    ) {
      return this.groupByDateColumn(
        query,
        columnName,
        groupingType,
        aggregateFunction,
      );
    } else {
      return this.groupByValueColumn(query, columnName, aggregateFunction);
    }
  }

  private async groupByEntityMappingColumn(
    query: any,
    columnId: string | null,
    groupingType: AnalyticsGroupingType | null,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    if (!columnId) {
      return this.calculateNoGroupingAmount(query, { charts_measure_subtype: null } as any);
    }

    const entityQuery = query.clone()
      .leftJoin('cehm.entity', 'entity')
      .andWhere('entity.id = :entityId', { entityId: columnId });

    const results = await entityQuery
      .select([
        `entity.name as label`,
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`
      ])
      .groupBy('entity.name')
      .getRawMany();

    return results.map(r => ({
      label: r.label?.toString() || 'Unknown',
      value: parseFloat(r.value) || 0
    }));
  }

  private async groupByDateFormField(
    query: any,
    groupingType: AnalyticsGroupingType,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    const dateFunction = this.chartsDataHelper.getDateTruncFunction(
      groupingType,
      'ffs.date_value',
    );

    const results = await query
      .select([
        `${dateFunction} as date_group`,
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`,
      ])
      .where('ffs.date_value IS NOT NULL')
      .groupBy(dateFunction)
      .orderBy(dateFunction, 'ASC')
      .getRawMany();

    return results.map((r) => ({
      label: this.chartsDataHelper.formatDateLabel(r.date_group, groupingType),
      value: parseFloat(r.value) || 0,
    }));
  }

  private async groupByValueFormField(
    query: any,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    const results = await query
      .select([
        'COALESCE(ffs.text_value, ffs.number_value::text, ffs.date_value::text) as label',
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`,
      ])
      .groupBy(
        'COALESCE(ffs.text_value, ffs.number_value::text, ffs.date_value::text)',
      )
      .getRawMany();

    return results.map((r) => ({
      label: r.label || 'Unknown',
      value: parseFloat(r.value) || 0,
    }));
  }

  private async groupByDateColumn(
    query: any,
    columnName: string,
    groupingType: AnalyticsGroupingType,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    const selectField = this.chartsDataHelper.getColumnSelectField(columnName);
    const dateFunction = this.chartsDataHelper.getDateTruncFunction(
      groupingType,
      selectField,
    );

    const results = await query
      .select([
        `${dateFunction} as date_group`,
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`,
      ])
      .groupBy(dateFunction)
      .orderBy(dateFunction, 'ASC')
      .getRawMany();

    return results.map((r) => ({
      label: this.chartsDataHelper.formatDateLabel(r.date_group, groupingType),
      value: parseFloat(r.value) || 0,
    }));
  }

  private async groupByValueColumn(
    query: any,
    columnName: string,
    aggregateFunction: string,
  ): Promise<Array<{ label: string; value: number }>> {
    const selectField = this.chartsDataHelper.getColumnSelectField(columnName);
    const labelField = this.chartsDataHelper.getColumnLabelField(columnName);

    const results = await query
      .select([
        `${labelField} as label`,
        `${aggregateFunction}(COALESCE(ffs.number_value, 0)) as value`,
      ])
      .groupBy(selectField)
      .addGroupBy(labelField)
      .getRawMany();

    return results.map((r) => ({
      label: r.label?.toString() || 'Unknown',
      value: parseFloat(r.value) || 0,
    }));
  }

  private getAggregateFunction(subtype: string | null): string {
    switch (subtype) {
      case ChartsMeasureSubtype.SUM:
      case null:
      case undefined:
        return 'SUM';
      case ChartsMeasureSubtype.AVERAGE:
        return 'AVG';
      case ChartsMeasureSubtype.MINIMUM:
        return 'MIN';
      case ChartsMeasureSubtype.MAXIMUM:
        return 'MAX';
      default:
        return 'SUM';
    }
  }
}
