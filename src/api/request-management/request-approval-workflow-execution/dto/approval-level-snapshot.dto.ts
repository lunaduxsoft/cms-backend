import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { ApiProperty } from '@nestjs/swagger';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

export class ApprovalLevelSnapshotDto {
  @ApiProperty()
  @Expose()
  id: Uuid;

  @ApiProperty()
  @Expose()
  approval_workflow_snapshot_id: Uuid;

  @ApiProperty()
  @Expose()
  assigned_user_id: Uuid;

  @ApiProperty()
  @Expose()
  approver_type: ApproverType;
}
