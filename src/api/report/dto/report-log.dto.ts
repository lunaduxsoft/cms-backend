import { Uuid } from 'src/common/types/common.type';
import { ReportStatus } from 'src/constants/enums/system.enums';
import {
  IsEnum,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from 'class-validator';

export class CreateReportLogDto {
  @IsUUID('4')
  report_id: Uuid;

  @IsEnum(ReportStatus)
  status: ReportStatus;

  @IsOptional()
  formatted_data?: any;

  @IsOptional()
  report_data?: any;

  @IsOptional()
  @IsString()
  excel_buffer_base64?: string;

  @IsOptional()
  @IsString()
  error_message?: string;

  @IsUUID('4')
  created_by: Uuid;
}

export class UpdateReportLogDto {
  @IsOptional()
  @IsEnum(ReportStatus)
  status?: ReportStatus;

  @IsOptional()
  formatted_data?: any;

  @IsOptional()
  report_data?: any;

  @IsOptional()
  @IsString()
  excel_buffer_base64?: string;

  @IsOptional()
  @IsString()
  error_message?: string;
}
