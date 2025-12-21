import { Injectable, BadRequestException } from '@nestjs/common';
import { SelectQueryBuilder } from 'typeorm';
import { ChartsAnalyticsComponentEntity } from '../entities/charts-analytics-component.entity';

@Injectable()
export class ChartsDateRangeFilterResolverService {
  applyDateFilter(
    qb: SelectQueryBuilder<any>,
    component: ChartsAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ) {
    if (component.grouping_form_field_id) {
      qb.innerJoin('case.case_form_type_mapping', 'cftm')
        .innerJoin('cftm.case_form_mapping', 'cfm')
        .innerJoin('cfm.form_submission', 'form_submission')
        .innerJoin('form_submission.form_field_submission', 'grouping_ffs')
        .andWhere('grouping_ffs.form_field_id = :groupingFormFieldId', {
          groupingFormFieldId: component.grouping_form_field_id,
        })
        .andWhere('grouping_ffs.date_value BETWEEN :from AND :to', range);
    } else if (component.grouping_column_name) {
      qb.andWhere(
        `case.${component.grouping_column_name} BETWEEN :from AND :to`,
        range,
      );
    } else {
      throw new BadRequestException(
        'Grouping column or form field must be specified',
      );
    }
  }
}
