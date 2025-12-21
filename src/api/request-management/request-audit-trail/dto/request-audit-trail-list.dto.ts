import { Uuid } from 'src/common/types/common.type';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { ApiProperty } from '@nestjs/swagger';

export class RequestAuditTraliListDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_id: Uuid;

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
  @Type(() => MinimalUserDto)
  performed_by_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_to_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  status: string;

  @ApiProperty()
  @Expose()
  remark: string;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;
}
