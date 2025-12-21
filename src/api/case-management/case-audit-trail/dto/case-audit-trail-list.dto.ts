import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { ApiProperty } from '@nestjs/swagger';

export class CaseAuditTraliListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  case_id: Uuid;

  @ApiProperty()
  @Expose()
  incident_status: boolean;

  @ApiProperty()
  @Expose()
  action_category: string;

  @ApiProperty()
  @Expose()
  action_type: string;

  @ApiProperty()
  @Expose()
  cta_type: string;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  group?: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  case_remark?: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  case_status?: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  case_sub_status?: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  performed_by_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_to_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;
}
