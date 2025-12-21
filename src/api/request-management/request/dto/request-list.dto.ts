import { ApiProperty } from '@nestjs/swagger';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';
import { RequestAssignmentDto } from './request-assignment.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

export class RequestListDto {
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
  @Type(() => MinimalObjectDto)
  form_type: MinimalObjectDto;

  @ApiProperty()
  @Expose()
  @Type(() => RequestAssignmentDto)
  request_assignment: RequestAssignmentDto;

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
  @Type(() => MinimalUserDto)
  created: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  updated: MinimalUserDto;
}
