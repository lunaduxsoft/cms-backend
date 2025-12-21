import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApprovalWorkflowEntity } from './approval-workflow.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { Uuid } from 'src/common/types/common.type';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('approval_workflow_levels')
export class ApprovalWorkflowLevelsEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  approval_workflow_id: Uuid;

  @Order()
  @ManyToOne(() => ApprovalWorkflowEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'approval_workflow_id' })
  approval_workflow: ApprovalWorkflowEntity;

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
  user: UserEntity;

  @Column({ type: 'int', nullable: true })
  submit_to_level_count?: number;

  @Column({ type: 'text', nullable: true })
  note?: string;
}
