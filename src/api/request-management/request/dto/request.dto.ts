import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { Uuid } from 'src/common/types/common.type';
import { RequestAssignmentDto } from './request-assignment.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';

export class RequestDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_id: string;

  @ApiProperty()
  @Expose()
  reference_id: string;

  @ApiProperty()
  @Expose()
  status: RequestStatus;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  created_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => Date)
  updated_at: Date;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalObjectDto)
  form_submission: MinimalObjectDto[];

  @ApiProperty()
  @Expose()
  @Type(() => RequestAssignmentDto)
  request_assignment: RequestAssignmentDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
