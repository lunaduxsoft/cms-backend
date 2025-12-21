import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

export class CreateApprovalSnapshotLevelDto {
  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  request_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsEnum(ApproverType)
  approver_type: ApproverType;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  assigned_user_id: Uuid;

  @ApiProperty()
  @IsNotEmpty()
  @IsUUID('4')
  approval_workflow_snapshot_id: Uuid;
}
