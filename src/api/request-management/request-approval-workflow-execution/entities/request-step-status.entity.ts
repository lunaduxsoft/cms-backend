import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { RequestEntity } from '../../request/entities/request.entity';
import { ApprovalWorkflowLevelsSnapshotEntity } from '../../request-approval-workflow-manager/entities/approval-workflow-levels-snapshot.entity';
import { RequestStepStatus } from 'src/constants/enums/request-management/approval-workflow.enum';

@Entity('request_step_status')
export class RequestStepStatusEntity {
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
  @Column({ type: 'uuid', nullable: true })
  approval_workflow_levels_snapshot_id?: Uuid;

  @Order()
  @ManyToOne(() => ApprovalWorkflowLevelsSnapshotEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'approval_workflow_levels_snapshot_id' })
  approval_workflow_levels_snapshot?: ApprovalWorkflowLevelsSnapshotEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_user_id' })
  assigned_user?: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  previous_step_id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  previous_assigned_user_id: Uuid;

  @Order()
  @Column({ type: 'text', nullable: true })
  step_status: RequestStepStatus;

  @Order()
  @Column({ type: 'text', nullable: true })
  remark: string;

  @Order()
  @Column({
    type: 'timestamptz',
    default: () => 'NOW()',
  })
  started_at: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  completed_at?: Date;
}
