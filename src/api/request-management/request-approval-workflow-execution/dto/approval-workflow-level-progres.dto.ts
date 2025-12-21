import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RequestStepStatusDto } from './request-step-status.dto';
import { Uuid } from 'src/common/types/common.type';

export class ApprovalWorkflowLevelProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;

  @ApiProperty()
  @Expose()
  assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user: MinimalUserDto;

  @ApiProperty()
  @Expose()
  @Type(() => RequestStepStatusDto)
  request_step_status: RequestStepStatusDto;
}
