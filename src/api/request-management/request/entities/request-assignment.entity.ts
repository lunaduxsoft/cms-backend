import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { RequestEntity } from './request.entity';
import { ApprovalWorkflowLevelsSnapshotEntity } from '../../request-approval-workflow-manager/entities/approval-workflow-levels-snapshot.entity';
import { Uuid } from 'src/common/types/common.type';
import { RequestAssignmentType } from 'src/constants/enums/request-management/request.enum';

@Entity('request_assignment')
export class RequestAssignmentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  request_id: Uuid;

  @Order()
  @Column({ type: 'text', default: RequestAssignmentType.APPROVER })
  request_assignment_type: RequestAssignmentType;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: RequestEntity;

  @Order()
  @Column({ type: 'uuid' })
  approval_workflow_level_snapshot_id: Uuid;

  @Order()
  @ManyToOne(() => ApprovalWorkflowLevelsSnapshotEntity)
  @JoinColumn({ name: 'approval_workflow_level_snapshot_id' })
  approval_workflow_level_snapshot: ApprovalWorkflowLevelsSnapshotEntity;

  @Order()
  @Column({ type: 'uuid' })
  assigned_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_user_id' })
  assigned_user: UserEntity;

  @Order()
  @Column({ type: 'boolean', default: true })
  is_active: boolean;
}
