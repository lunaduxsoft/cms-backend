import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

export class RequestActiveStepApprovalLevelDto {
  @ApiProperty()
  @Expose()
  approval_workflow_snapshot_id: Uuid;

  @ApiProperty()
  @Expose()
  sequence_order: number;
}

export class ActiveRequestStepDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  request_id: Uuid;

  @ApiProperty()
  @Expose()
  step_status: string;

  @ApiProperty()
  @Expose()
  approval_workflow_levels_snapshot_id: Uuid;

  @ApiProperty()
  @Expose()
  assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  previous_step_id: Uuid;

  @ApiProperty()
  @Expose()
  previous_assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => RequestActiveStepApprovalLevelDto)
  approval_workflow_levels_snapshot?: RequestActiveStepApprovalLevelDto;
}
