import { Expose, Type } from 'class-transformer';
import { ValidateNested } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

export class ApprovalWorkflowLevelsSnapshotDto {
  @Expose()
  id: Uuid;

  @Expose()
  sequence_order: number;

  @Expose()
  approver_type: ApproverType;

  @Expose()
  assigned_user_id: string | null;

  @Expose()
  submit_to_level_count: number | null;

  @Expose()
  note: string | null;
}

export class ApprovalWorkflowSnapshotDto {
  @Expose()
  id: Uuid;

  @Expose()
  request_id: Uuid;

  @Expose()
  @Type(() => ApprovalWorkflowLevelsSnapshotDto)
  @ValidateNested({ each: true })
  approval_workflow_level_snapshots: ApprovalWorkflowLevelsSnapshotDto[];
}
