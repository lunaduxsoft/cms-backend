import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import {
  RulesLogicalOperator,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { ReportDBFields } from 'src/constants/enums/system.enums';

export class ReportConditionsListDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  logical_operator: RulesLogicalOperator;

  @Expose()
  column_name: ReportDBFields;

  @Expose()
  column_id: Uuid;

  @Expose()
  operator: RulesOperator;

  @Expose()
  values: string[];

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;
}
