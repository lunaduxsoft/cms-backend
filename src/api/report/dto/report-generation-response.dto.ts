// dto/report-generation-response.dto.ts
import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ReportStatus } from 'src/constants/enums/system.enums';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
export class ReportStatusDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  report: MinimalObjectDto;

  @Expose()
  status: ReportStatus;

  // @Expose()
  // formatted_data: any;

  // @Expose()
  // report_data: any;

  @Expose()
  excel_buffer_base64: any;

  @Expose()
  error_message: string;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}

export class ReportHistoryDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  report: MinimalObjectDto;

  @Expose()
  status: ReportStatus;

  @Expose()
  excel_buffer_base64: string;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;

  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}

export class ReportDownloadDto {
  @Expose()
  @Type(() => MinimalObjectDto)
  report: MinimalObjectDto;

  @Expose()
  status: ReportStatus;

  @Expose()
  excel_buffer_base64: string;
}
