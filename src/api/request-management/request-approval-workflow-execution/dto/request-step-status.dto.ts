import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

export class RequestStepStatusDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  step_status: RequestStepStatus;

  @ApiProperty()
  @Expose()
  remark?: string;

  @ApiProperty()
  @Expose()
  started_at: Date | null;

  @ApiProperty()
  @Expose()
  completed_at: Date | null;

  @ApiProperty()
  @Expose()
  @Type(() => MinimalUserDto)
  assigned_user?: MinimalUserDto;
}
