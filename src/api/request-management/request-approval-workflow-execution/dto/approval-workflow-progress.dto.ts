import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ApprovalWorkflowLevelProgressDto } from './approval-workflow-level-progres.dto';

export class ApprovalWorkflowProgressDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  @Type(() => ApprovalWorkflowLevelProgressDto)
  approval_workflow_level_snapshots: ApprovalWorkflowLevelProgressDto[];
}
