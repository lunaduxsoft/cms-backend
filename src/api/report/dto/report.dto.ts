import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { ReportConditionsListDto } from './report-condition-list.dto';
import { ReportColumnsListDto } from './report-column-list.dto';
import { ReportCaseDetailsListDto } from './report-case-details-list.dto';

export class ReportDto {
  @Expose()
  id: Uuid;

  @Expose()
  name: string;

  @Expose()
  description: string;

  @Expose()
  criteria_pattern: string;

  @Expose()
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto;

  @Expose()
  @Type(() => MinimalObjectDto)
  form: MinimalObjectDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;

  @Expose()
  @Type(() => ReportConditionsListDto)
  report_condition: ReportConditionsListDto[];

  @Expose()
  @Type(() => ReportColumnsListDto)
  report_columns: ReportColumnsListDto[];

  @Expose()
  @Type(() => ReportCaseDetailsListDto)
  case_details: ReportCaseDetailsListDto[];
}
