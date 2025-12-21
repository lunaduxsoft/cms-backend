import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { ReportStatus } from 'src/constants/enums/system.enums';

export class ReportLogListDto {
  @Expose()
  id: Uuid;

  @Expose()
  @Type(() => MinimalObjectDto)
  report: MinimalObjectDto;

  @Expose()
  status: ReportStatus;

  @Expose()
  formatted_data: any;

  @Expose()
  report_data: any;

  @Expose()
  excel_buffer_base64: string;

  @Expose()
  error_message: string;

  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}
