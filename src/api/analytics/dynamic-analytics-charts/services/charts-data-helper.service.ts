import { Injectable, Logger } from '@nestjs/common';
import { 
  AnalyticsGroupingType, 
  AnalyticsSortByType,
  AnalyticsGroupingColumnType,
  AnalyticsDBFields,
  ChartsMeasureSubtype
} from 'src/constants/enums/analytics.enums';

@Injectable()
export class ChartsDataHelperService {
  private readonly logger = new Logger(ChartsDataHelperService.name);

  applySorting(
    results: Array<{ label: string; value: number }>,
    sortBy: AnalyticsSortByType | null,
  ): Array<{ label: string; value: number }> {
    if (!sortBy || sortBy === AnalyticsSortByType.NONE) {
      return results;
    }

    switch (sortBy) {
      case AnalyticsSortByType.LABEL_ASCENDING:
        return results.sort((a, b) => a.label.localeCompare(b.label));
      case AnalyticsSortByType.LABEL_DESCENDING:
        return results.sort((a, b) => b.label.localeCompare(a.label));
      case AnalyticsSortByType.VALUE_ASCENDING:
        return results.sort((a, b) => a.value - b.value);
      case AnalyticsSortByType.VALUE_DESCENDING:
        return results.sort((a, b) => b.value - a.value);
      default:
        return results;
    }
  }

  formatDateLabel(date: Date, groupingType: AnalyticsGroupingType): string {
    const d = new Date(date);
    
    switch (groupingType) {
      case AnalyticsGroupingType.DAY:
        const day = d.getDate().toString().padStart(2, '0');
        const month = (d.getMonth() + 1).toString().padStart(2, '0');
        const year = d.getFullYear().toString();
        return `${day}-${month}-${year}`;
      case AnalyticsGroupingType.MONTH:
        return d.toLocaleString('default', { month: 'long', year: 'numeric' });
      case AnalyticsGroupingType.YEAR:
        return d.getFullYear().toString(); 
      default:
        const defaultDay = d.getDate().toString().padStart(2, '0');
        const defaultMonth = (d.getMonth() + 1).toString().padStart(2, '0');
        const defaultYear = d.getFullYear().toString();
        return `${defaultDay}-${defaultMonth}-${defaultYear}`;
    }
  }

  isDateGrouping(groupingType: AnalyticsGroupingType): boolean {
    return [
      AnalyticsGroupingType.DAY,
      AnalyticsGroupingType.MONTH,
      AnalyticsGroupingType.YEAR
    ].includes(groupingType);
  }

  isDateColumn(columnName: string): boolean {
    return ['created_at', 'updated_at'].includes(columnName);
  }

  getDateTruncFunction(groupingType: AnalyticsGroupingType, fieldName: string): string {
    switch (groupingType) {
      case AnalyticsGroupingType.DAY:
        return `DATE_TRUNC('day', ${fieldName})`;
      case AnalyticsGroupingType.MONTH:
        return `DATE_TRUNC('month', ${fieldName})`;
      case AnalyticsGroupingType.YEAR:
        return `DATE_TRUNC('year', ${fieldName})`;
      default:
        return `DATE_TRUNC('day', ${fieldName})`;
    }
  }

  getColumnSelectField(columnName: string): string {
    if (columnName === AnalyticsDBFields.assigned_group_id) {
      return 'case_assignment.assigned_group_id';
    }
    return `case.${columnName}`;
  }

  getColumnLabelField(columnName: string): string {
    switch (columnName) {
      case AnalyticsDBFields.product_type_id:
        return 'product_type.name';
      case AnalyticsDBFields.assigned_group_id:
        return 'assigned_group.name';
      case AnalyticsDBFields.incident_categorization_id:
        return 'incident_categorization.name';
      case AnalyticsDBFields.case_status_id:
        return 'case_status.name';
      case AnalyticsDBFields.case_sub_status_id:
        return 'case_sub_status.name';
      case AnalyticsDBFields.created_by:
        return 'created.name';
      case AnalyticsDBFields.is_active:
        return `CASE WHEN case.is_active = true THEN 'Pending' ELSE 'Closed' END`;
      case AnalyticsDBFields.created_at:
        return 'case.created_at';
      case AnalyticsDBFields.updated_at:
        return 'case.updated_at';
      default:
        return `case.${columnName}`;
    }
  }

  getGroupingColumnField(
    columnName: string | null,
    columnId: string | null,
    columnType: AnalyticsGroupingColumnType | null
  ): string {
    switch (columnType) {
      case AnalyticsGroupingColumnType.STATIC:
        if (!columnName) {
          return 'case.id'; 
        }
        return this.getColumnSelectField(columnName);
      case AnalyticsGroupingColumnType.FORMFIELD:
        return 'ffs.value';
      case AnalyticsGroupingColumnType.ENTITY_MAPPING:
        if (!columnId) {
          return 'case.id';
        }
        return `entity.${columnId}`;
      default:
        if (!columnName) {
          return 'case.id';
        }
        return this.getColumnSelectField(columnName);
    }
  }

  getGroupingColumnLabelField(
    columnName: string | null,
    columnId: string | null,
    columnType: AnalyticsGroupingColumnType | null
  ): string {
    switch (columnType) {
      case AnalyticsGroupingColumnType.STATIC:
        if (!columnName) {
          return 'Unknown';
        }
        return this.getColumnLabelField(columnName);
      case AnalyticsGroupingColumnType.FORMFIELD:
        return 'COALESCE(ffs.text_value, ffs.number_value::text, ffs.date_value::text)';
      case AnalyticsGroupingColumnType.ENTITY_MAPPING:
        if (!columnId) {
          return 'Unknown';
        }
        return `entity.${columnId}`;
      default:
        if (!columnName) {
          return 'Unknown';
        }
        return this.getColumnLabelField(columnName);
    }
  }

  getAmountDisplayLabel(subtype: string | null, value: number): string {
    switch (subtype) {
      case ChartsMeasureSubtype.SUM:
      case null:
      case undefined:
        return value.toLocaleString('en-US', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        });
      case ChartsMeasureSubtype.AVERAGE:
        return value.toLocaleString('en-US', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        });
      case ChartsMeasureSubtype.MINIMUM:
      case ChartsMeasureSubtype.MAXIMUM:
        return value.toLocaleString('en-US', { 
          minimumFractionDigits: 2, 
          maximumFractionDigits: 2 
        });
      default:
        return value.toString();
    }
  }
  
  formatAmountResultsToChartsData(
    results: Array<{ label: string; value: number }>,
    subtype: string | null,
    maxGrouping?: number
  ): Array<{ label: string; value: string }> {
    let processedResults = results;
    
    if (maxGrouping && maxGrouping > 0) {
      processedResults = results.slice(0, maxGrouping);
    }
  
    return processedResults.map(result => ({
      label: result.label?.toString() || 'Unknown',
      value: this.getAmountDisplayLabel(subtype, result.value)
    }));
  }

  formatResultsToChartsData(
    results: Array<{ label: string; value: number }>,
    maxGrouping?: number
  ): Array<{ label: string; value: string }> {
    let processedResults = results;
    
    if (maxGrouping && maxGrouping > 0) {
      processedResults = results.slice(0, maxGrouping);
    }

    return processedResults.map(result => ({
      label: result.label?.toString() || 'Unknown',
      value: result.value?.toString() || '0'
    }));
  }

  isStackedChart(graphType: string): boolean {
    return ['STACKED_COLUMN', 'STACKED_BAR', 'AREA'].includes(graphType);
  }
  
  formatStackedChartsData(
    results: Array<{ 
      primary_label: string; 
      stack_label: string; 
      value: number; 
    }>,
    subtype?: string | null,
    maxGrouping?: number
  ): { 
    labels: string[]; 
    datasets: Array<{ 
      label: string; 
      data: number[]; 
      stack_data: Record<string, number>; 
    }> 
  } {
    const primaryLabels = [...new Set(results.map(r => r.primary_label))];
    
    const stackLabels = [...new Set(results.map(r => r.stack_label))];
    
    let limitedPrimaryLabels = primaryLabels;
    if (maxGrouping && maxGrouping > 0) {
      limitedPrimaryLabels = primaryLabels.slice(0, maxGrouping);
    }
    
    const datasets = stackLabels.map(stackLabel => {
      const stackData: Record<string, number> = {};
      const dataArray: number[] = [];
      
      limitedPrimaryLabels.forEach(primaryLabel => {
        const result = results.find(
          r => r.primary_label === primaryLabel && r.stack_label === stackLabel
        );
        const value = result?.value || 0;
        stackData[primaryLabel] = value;
        dataArray.push(value);
      });
      
      return {
        label: stackLabel,
        data: dataArray,
        stack_data: stackData
      };
    });
    
    return {
      labels: limitedPrimaryLabels,
      datasets
    };
  }

  getColumnNameForTable(
    groupingColumnName: string | null,
  ): string {

    switch (groupingColumnName) {
      case AnalyticsDBFields.product_type_id:
        return 'Product Type';
      case AnalyticsDBFields.assigned_group_id:
        return 'Department';
      case AnalyticsDBFields.incident_categorization_id:
        return 'Incident Categorization';
      case AnalyticsDBFields.is_active:
        return 'Incident Status';
      case AnalyticsDBFields.case_status_id:
        return 'Case Stage';
      case AnalyticsDBFields.case_sub_status_id:
        return 'Case Status';
      case AnalyticsDBFields.created_by:
        return 'Created By';
      case AnalyticsDBFields.created_at:
        return 'Created Date';
      case AnalyticsDBFields.updated_at:
        return 'Updated Date';
      default:
        return groupingColumnName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
    
  }

  formatTableData(
    data: Array<{ label: string; value: string }>,
    column_name: string,
    measureType: string
  ): {
    column_name: string;
    measure_type: string;
    rows: Array<{ label: string; value: string }>;
    total: string;
  } {
    const total = data.reduce((sum, item) => {
      const value = parseFloat(item.value) || 0;
      return sum + value;
    }, 0);

    const measure_type = measureType === 'COUNT' ? 'Record Count' : 'Amount';

    return {
      column_name,
      measure_type,
      rows: data,
      total: measureType === 'COUNT' ? total.toString() : total.toLocaleString('en-US', { 
        minimumFractionDigits: 2, 
        maximumFractionDigits: 2 
      })
    };
  }
}
