import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { RequestEntity } from '../../request/entities/request.entity';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';
import { ApprovalWorkflowSnapshotEntity } from './approval-workflow-snapshot.entity';
import { RequestStepStatusEntity } from '../../request-approval-workflow-execution/entities/request-step-status.entity';

@Entity('approval_workflow_levels_snapshot')
export class ApprovalWorkflowLevelsSnapshotEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  request_id: Uuid;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: RequestEntity;

  @Order()
  @Column({ type: 'uuid' })
  approval_workflow_snapshot_id: Uuid;

  @Order()
  @ManyToOne(() => ApprovalWorkflowSnapshotEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'approval_workflow_snapshot_id' })
  approval_workflow_snapshot: ApprovalWorkflowSnapshotEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Column({ type: 'text' })
  approver_type: ApproverType;

  @Column({ type: 'uuid', nullable: true })
  assigned_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'assigned_user_id' })
  assigned_user: UserEntity;

  @Column({ type: 'int', nullable: true })
  submit_to_level_count?: number;

  @Column({ type: 'text', nullable: true })
  note?: string;

  @Order()
  @Column({ nullable: true, type: 'uuid' })
  approval_workflow_level_id?: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  latest_request_step_status_id?: Uuid;

  @ManyToOne(() => RequestStepStatusEntity, { onDelete: 'SET NULL' })
  @JoinColumn({
    name: 'latest_request_step_status_id',
    referencedColumnName: 'id',
  })
  latest_request_step_status?: RequestStepStatusEntity;

  @OneToMany(
    () => RequestStepStatusEntity,
    (stepStatus) => stepStatus.approval_workflow_levels_snapshot,
  )
  request_step_status: RequestStepStatusEntity;
}
