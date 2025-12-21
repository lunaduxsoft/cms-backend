import {
  IsString,
  IsArray,
  ValidateNested,
  IsUUID,
  IsEnum,
  IsOptional,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ReportDBFields } from 'src/constants/enums/system.enums';
import {
  RulesLogicalOperator,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { OnlyOnePresent } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/validators/only-one-present.validator';

export class UpdateReportRulesDto {
  @IsOptional()
  @IsNumber()
  sequence_order: number;

  @IsOptional()
  @IsEnum(RulesLogicalOperator)
  logical_operator: RulesLogicalOperator;

  @IsOptional()
  @IsEnum(ReportDBFields)
  column_name: ReportDBFields;

  @IsOptional()
  @IsString()
  column_id: string;

  @IsOptional()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @IsOptional()
  @IsArray()
  values: string[];

  @OnlyOnePresent('column_name', 'column_id', {
    message: 'Only one of column_name or column_id should be provided.',
  })
  _mutualExclusiveCheck: any;
}

export class UpdateReportColumnDto {
  @IsOptional()
  @IsUUID('4')
  form_field_id: Uuid;

  @IsOptional()
  @IsNumber()
  sequence_order: number;
}

export class UpdateReportCaseDetailsDto {
  @IsOptional()
  @IsNumber()
  sequence_order: number;

  @IsOptional()
  @IsEnum(ReportDBFields)
  column_name: ReportDBFields;

  @IsOptional()
  @IsString()
  column_id: string;

  @OnlyOnePresent('column_name', 'column_id', {
    message: 'Only one of column_name or column_id should be provided.',
  })
  _mutualExclusiveCheck: any;
}

export class UpdateReportDto {
  @IsOptional()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description: string;

  @IsOptional()
  @IsUUID('4')
  form_type_id: Uuid;

  @IsOptional()
  @IsUUID('4')
  form_id: Uuid;

  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateReportRulesDto)
  rules: UpdateReportRulesDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateReportColumnDto)
  columns: UpdateReportColumnDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateReportCaseDetailsDto)
  case_details: UpdateReportCaseDetailsDto[];
}
