// charts-count-data.strategy.ts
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
import { AnalyticsGroupingType, AnalyticsGroupingColumnType } from 'src/constants/enums/analytics.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class ChartsCountDataStrategy {
  private readonly logger = new Logger(ChartsCountDataStrategy.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly chartsDataHelper: ChartsDataHelperService,
    private readonly chartsRuleEvaluator: ChartsRuleEvaluatorService,
  ) {}

  async computeCountData(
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
        const stackedResults = results as Array<{
          primary_label: string;
          stack_label: string;
          value: number;
        }>;
        return stackedResults.map((r) => ({
          label: `${r.primary_label} - ${r.stack_label}`,
          value: r.value.toString(),
        }));
      } else {
        return this.chartsDataHelper.formatResultsToChartsData(
          results as Array<{ label: string; value: number }>,
          component.maximum_grouping,
        );
      }
    } catch (error) {
      logError('Error computing count data for charts', this.logger, error);
      throw new InternalServerErrorException('Failed to compute count data');
    }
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

  private async applyGrouping(
    query: any,
    component: ChartsAnalyticsComponentEntity,
  ): Promise<Array<{ label: string; value: number }> | Array<{ 
    primary_label: string; 
    stack_label: string; 
    value: number; 
  }>> {
    const { 
      grouping_column_name, 
      grouping_column_id,
      grouping_column_type,
      grouping_form_field_id, 
      grouping_type,
      graph_type,
    } = component;

    if (this.chartsDataHelper.isStackedChart(graph_type)) {
      return this.applyStackedGrouping(query, component);
    }

    if (grouping_form_field_id) {
      return this.groupByFormField(query, grouping_form_field_id, grouping_type);
    } else if (grouping_column_name || grouping_column_id) {
      return this.groupByColumn(query, grouping_column_name, grouping_column_id, grouping_column_type, grouping_type);
    } else {
      const count = await query.getCount();
      return [{ label: 'Total', value: count }];
    }
  }

  private async groupByFormField(
    query: any,
    formFieldId: string,
    groupingType: AnalyticsGroupingType | null,
  ): Promise<Array<{ label: string; value: number }>> {
    const formFieldQuery = query
      .clone()
      .andWhere('ffs.form_field_id = :formFieldId', { formFieldId });

    if (groupingType && this.chartsDataHelper.isDateGrouping(groupingType)) {
      const dateFunction = this.chartsDataHelper.getDateTruncFunction(
        groupingType,
        'ffs.date_value',
      );

      const results = await formFieldQuery
        .select([
          `${dateFunction} as date_group`,
          'COUNT(DISTINCT case.id) as value',
        ])
        .where('ffs.date_value IS NOT NULL')
        .groupBy(dateFunction)
        .orderBy(dateFunction, 'ASC')
        .getRawMany();

      return results.map((r) => ({
        label: this.chartsDataHelper.formatDateLabel(
          r.date_group,
          groupingType,
        ),
        value: parseInt(r.value, 10),
      }));
    } else {
      const formFieldInfo = await formFieldQuery
        .select(['ff.field_id', 'field.type'])
        .leftJoin('ff.field', 'field')
        .getRawOne();

      if (!formFieldInfo) {
        return [];
      }

      const fieldType = formFieldInfo.type;
      let selectClause: string;
      let groupByClause: string;

      switch (fieldType) {
        case 'DATE':
          selectClause = 'ffs.date_value::text as label';
          groupByClause = 'ffs.date_value';
          break;
        case 'NUMBER':
          selectClause = 'ffs.number_value::text as label';
          groupByClause = 'ffs.number_value';
          break;
        case 'DROPDOWN SINGLE':
          selectClause = 'COALESCE(fo.name, ffs.selected_id[1]::text) as label';
          groupByClause = 'ffs.selected_id';
          formFieldQuery.leftJoin(
            'field_option',
            'fo',
            'fo.id = ANY(ffs.selected_id)',
          );
          break;
        case 'DROPDOWN MULTI':
          // For multi-select, we'll need to handle this differently
          // For now, use the selected_id array as label
          selectClause = "array_to_string(ffs.selected_id, ', ') as label";
          groupByClause = 'ffs.selected_id';
          break;
        case 'TEXT':
        case 'TEXT AREA':
        case 'ALPHA_NUMERIC':
        case 'EMAIL':
        case 'PASSWORD':
        default:
          selectClause = 'ffs.text_value as label';
          groupByClause = 'ffs.text_value';
          break;
      }

      const results = await formFieldQuery
        .select([selectClause, 'COUNT(DISTINCT case.id) as value'])
        .where(`${groupByClause} IS NOT NULL`)
        .groupBy(groupByClause)
        .getRawMany();

      return results.map((r) => ({
        label: r.label || 'Unknown',
        value: parseInt(r.value, 10),
      }));
    }
  }

  private async groupByColumn(
    query: any,
    columnName: string | null,
    columnId: string | null,
    columnType: AnalyticsGroupingColumnType | null,
    groupingType: AnalyticsGroupingType | null,
  ): Promise<Array<{ label: string; value: number }>> {
    switch (columnType) {
      case AnalyticsGroupingColumnType.STATIC:
        return this.groupByStaticColumn(query, columnName, groupingType);
      case AnalyticsGroupingColumnType.FORMFIELD:
        // This should not be called for form fields - use groupByFormField instead
        const count = await query.getCount();
        return [{ label: 'Total', value: count }];
      case AnalyticsGroupingColumnType.ENTITY_MAPPING:
        return this.groupByEntityMappingColumn(query, columnId, groupingType);
      default:
        return this.groupByStaticColumn(query, columnName, groupingType);
    }
  }

  private async groupByStaticColumn(
    query: any,
    columnName: string | null,
    groupingType: AnalyticsGroupingType | null,
  ): Promise<Array<{ label: string; value: number }>> {
    if (!columnName) {
      const count = await query.getCount();
      return [{ label: 'Total', value: count }];
    }

    if (groupingType && this.chartsDataHelper.isDateGrouping(groupingType) && 
        this.chartsDataHelper.isDateColumn(columnName)) {
      const selectField = this.chartsDataHelper.getColumnSelectField(columnName);
      const dateFunction = this.chartsDataHelper.getDateTruncFunction(
        groupingType,
        selectField,
      );

      const results = await query
        .select([
          `${dateFunction} as date_group`,
          'COUNT(DISTINCT case.id) as value',
        ])
        .groupBy(dateFunction)
        .orderBy(dateFunction, 'ASC')
        .getRawMany();

      return results.map((r) => ({
        label: this.chartsDataHelper.formatDateLabel(
          r.date_group,
          groupingType,
        ),
        value: parseInt(r.value, 10),
      }));
    } else {

      const selectField = this.chartsDataHelper.getColumnSelectField(columnName);
      const labelField = this.chartsDataHelper.getColumnLabelField(columnName);

      const results = await query
        .select([`${labelField} as label`, 'COUNT(DISTINCT case.id) as value'])
        .groupBy(selectField)
        .addGroupBy(labelField)
        .getRawMany();

      return results.map((r) => ({
        label: r.label?.toString() || 'Unknown',
        value: parseInt(r.value, 10),
      }));
    }
  }

  private async groupByEntityMappingColumn(
    query: any,
    columnId: string | null,
    groupingType: AnalyticsGroupingType | null,
  ): Promise<Array<{ label: string; value: number }>> {
    if (!columnId) {
      const count = await query.getCount();
      return [{ label: 'Total', value: count }];
    }

    const entityQuery = query.clone()
      .leftJoin('cehm.entity', 'entity')
      .andWhere('entity.id = :entityId', { entityId: columnId });

    const results = await entityQuery
      .select([
        `entity.name as label`,
        'COUNT(DISTINCT case.id) as value'
      ])
      .groupBy('entity.name')
      .getRawMany();

    return results.map(r => ({
      label: r.label?.toString() || 'Unknown',
      value: parseInt(r.value, 10)
    }));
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
        const formFieldInfo = await query
          .clone()
          .select(['ff_primary.field_id', 'field_primary.type'])
          .leftJoin('ffs_primary.form_field', 'ff_primary')
          .leftJoin('ff_primary.field', 'field_primary')
          .andWhere('ffs_primary.form_field_id = :primaryFormFieldId', {
            primaryFormFieldId: grouping_form_field_id,
          })
          .getRawOne();

        if (formFieldInfo) {
          const fieldType = formFieldInfo.type;
          switch (fieldType) {
            case 'DATE':
              primaryGroupField = 'ffs_primary.date_value';
              primaryGroupLabel = 'ffs_primary.date_value::text';
              break;
            case 'NUMBER':
              primaryGroupField = 'ffs_primary.number_value';
              primaryGroupLabel = 'ffs_primary.number_value::text';
              break;
            case 'DROPDOWN SINGLE':
              primaryGroupField = 'ffs_primary.selected_id';
              primaryGroupLabel =
                'COALESCE(fo_primary.name, ffs_primary.selected_id[1]::text)';
              break;
            case 'DROPDOWN MULTI':
              primaryGroupField = 'ffs_primary.selected_id';
              primaryGroupLabel =
                "array_to_string(ffs_primary.selected_id, ', ')";
              break;
            default:
              primaryGroupField = 'ffs_primary.text_value';
              primaryGroupLabel = 'ffs_primary.text_value';
              break;
          }
        } else {
          primaryGroupField =
            'COALESCE(ffs_primary.text_value, ffs_primary.number_value::text, ffs_primary.date_value::text)';
          primaryGroupLabel = primaryGroupField;
        }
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
        const stackedFormFieldInfo = await query
          .clone()
          .select(['ff_stacked.field_id', 'field_stacked.type'])
          .leftJoin('ffs_stacked.form_field', 'ff_stacked')
          .leftJoin('ff_stacked.field', 'field_stacked')
          .andWhere('ffs_stacked.form_field_id = :stackedFormFieldId', {
            stackedFormFieldId: grouping_stacked_form_field_id,
          })
          .getRawOne();

        if (stackedFormFieldInfo) {
          const fieldType = stackedFormFieldInfo.type;
          switch (fieldType) {
            case 'DATE':
              stackedGroupField = 'ffs_stacked.date_value';
              stackedGroupLabel = 'ffs_stacked.date_value::text';
              break;
            case 'NUMBER':
              stackedGroupField = 'ffs_stacked.number_value';
              stackedGroupLabel = 'ffs_stacked.number_value::text';
              break;
            case 'DROPDOWN SINGLE':
              stackedGroupField = 'ffs_stacked.selected_id';
              stackedGroupLabel =
                'COALESCE(fo_stacked.name, ffs_stacked.selected_id[1]::text)';
              break;
            case 'DROPDOWN MULTI':
              stackedGroupField = 'ffs_stacked.selected_id';
              stackedGroupLabel =
                "array_to_string(ffs_stacked.selected_id, ', ')";
              break;
            default:
              stackedGroupField = 'ffs_stacked.text_value';
              stackedGroupLabel = 'ffs_stacked.text_value';
              break;
          }
        } else {
          stackedGroupField =
            'COALESCE(ffs_stacked.text_value, ffs_stacked.number_value::text, ffs_stacked.date_value::text)';
          stackedGroupLabel = stackedGroupField;
        }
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

      if (primaryGroupLabel.includes('fo_primary.name')) {
        stackedQuery = stackedQuery.leftJoin(
          'field_option',
          'fo_primary',
          'fo_primary.id = ANY(ffs_primary.selected_id)',
        );
      }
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

      if (stackedGroupLabel.includes('fo_stacked.name')) {
        stackedQuery = stackedQuery.leftJoin(
          'field_option',
          'fo_stacked',
          'fo_stacked.id = ANY(ffs_stacked.selected_id)',
        );
      }
    } else if (grouping_stacked_column_type === AnalyticsGroupingColumnType.ENTITY_MAPPING && grouping_stacked_column_id) {
      stackedQuery = stackedQuery
        .leftJoin('cehm.entity', 'entity_stacked')
        .andWhere('entity_stacked.id = :stackedEntityId', { stackedEntityId: grouping_stacked_column_id });
    }

    const results = await stackedQuery
      .select([
        `${primaryGroupLabel} as primary_label`,
        `${stackedGroupLabel} as stack_label`,
        'COUNT(DISTINCT case.id) as value',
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
      value: parseInt(r.value, 10),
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
}
