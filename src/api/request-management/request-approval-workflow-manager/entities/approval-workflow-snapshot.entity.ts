import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { RequestEntity } from '../../request/entities/request.entity';
import { ApprovalWorkflowLevelsSnapshotEntity } from './approval-workflow-levels-snapshot.entity';
import { CaseStepStatusEntity } from 'src/api/case-management/case-workflow-execution/entities/case-step-status.entity';
import { RequestStepStatusEntity } from '../../request-approval-workflow-execution/entities/request-step-status.entity';

@Entity('approval_workflow_snapshot')
export class ApprovalWorkflowSnapshotEntity {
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
  approval_workflow_id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;

  @OneToMany(
    () => ApprovalWorkflowLevelsSnapshotEntity,
    (rule) => rule.approval_workflow_snapshot,
    {
      onDelete: 'CASCADE',
    },
  )
  approval_workflow_level_snapshots: ApprovalWorkflowLevelsSnapshotEntity[];
}
