import {
  IsString,
  IsNotEmpty,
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

export class ReportRulesDto {
  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;

  @IsNotEmpty()
  @IsEnum(RulesLogicalOperator)
  logical_operator: RulesLogicalOperator;

  @IsOptional()
  @IsEnum(ReportDBFields)
  column_name: ReportDBFields;

  @IsOptional()
  @IsString()
  column_type: string;

  @IsOptional()
  @IsString()
  column_id: string;

  @IsNotEmpty()
  @IsEnum(RulesOperator)
  operator: RulesOperator;

  @IsArray()
  @IsNotEmpty()
  values: string[];

  @OnlyOnePresent('column_name', 'column_id', {
    message: 'Only one of column_name or column_id should be provided.',
  })
  _mutualExclusiveCheck: any;
}

export class ReportColumnDto {
  @IsNotEmpty()
  @IsUUID('4')
  form_field_id: Uuid;

  @IsNotEmpty()
  @IsNumber()
  sequence_order: number;
}

export class ReportCaseDetailsDto {
  @IsNotEmpty()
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

export class CreateReportDto {
  @IsNotEmpty()
  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  description: string;

  // @IsNotEmpty()
  // @IsUUID('4')
  // form_type_id: Uuid;

  // @IsNotEmpty()
  // @IsUUID('4')
  // form_id: Uuid;
  @IsArray({ message: 'form_type_ids must be an array' })
  @IsUUID(4, { each: true, message: 'Each Form Type ID must be a valid UUID.' })
  @IsNotEmpty({ message: 'form_type_ids cannot be empty.' })
  form_type_ids: string[];

  @IsArray({ message: 'form_ids must be an array' })
  @IsUUID(4, { each: true, message: 'Each Form ID must be a valid UUID.' })
  @IsNotEmpty({ message: 'form_ids cannot be empty.' })
  form_ids: string[];

  @IsOptional()
  @IsString()
  criteria_pattern: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReportRulesDto)
  rules: ReportRulesDto[];

  @IsNotEmpty()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReportColumnDto)
  columns: ReportColumnDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ReportCaseDetailsDto)
  case_details: ReportCaseDetailsDto[];
}
