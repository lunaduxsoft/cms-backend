import { Injectable, BadRequestException } from '@nestjs/common';
import { KPIAnalyticsComponentEntity } from 'src/api/analytics/dynamic-analytics-kpi/entities/kpi-analytics-component.entity';
import { SelectQueryBuilder } from 'typeorm';

@Injectable()
export class DateRangeFilterResolverService {
  applyDateFilter(
    qb: SelectQueryBuilder<any>,
    component: KPIAnalyticsComponentEntity,
    range: { from: Date; to: Date },
  ) {
    if (component.duration_form_field_id) {
      qb.innerJoin('case.case_form_type_mapping', 'cftm')
        .innerJoin('cftm.case_form_mapping', 'cfm')
        .innerJoin('cfm.form_submission', 'form_submission')
        .innerJoin('form_submission.form_field_submission', 'duration_ffs')
        .andWhere('duration_ffs.form_field_id = :durationFormFieldId', {
          durationFormFieldId: component.duration_form_field_id,
        })
        .andWhere('duration_ffs.date_value BETWEEN :from AND :to', range);
    } else if (component.duration_column_name) {
      qb.andWhere(
        `case.${component.duration_column_name} BETWEEN :from AND :to`,
        range,
      );
    } else {
      throw new BadRequestException(
        'Duration column or form field must be specified',
      );
    }
  }
}
