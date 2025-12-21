import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { CaseRemarkEntity } from 'src/api/case-management/case-remark/entities/case-remark.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';
import { CaseSubStatusEntity } from 'src/api/case-management-workspace/case-sub-status/entities/case-sub-status.entity';

@Entity('case_audit_trail')
export class CaseAuditTrailEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  group_id?: Uuid;

  @Order()
  @ManyToOne(() => GroupEntity)
  @JoinColumn({ name: 'group_id' })
  group?: GroupEntity;

  @Order()
  @Column({ type: 'uuid' })
  performed_by_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'performed_by_user_id' })
  performed_by_user: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_to_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_to_user_id' })
  assigned_to_user?: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_remark_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseRemarkEntity)
  @JoinColumn({ name: 'case_remark_id' })
  case_remark?: CaseRemarkEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_sub_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseSubStatusEntity)
  @JoinColumn({ name: 'case_sub_status_id' })
  case_sub_status?: CaseSubStatusEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_status_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseStatusEntity)
  @JoinColumn({ name: 'case_status_id' })
  case_status?: CaseStatusEntity;

  @Order()
  @Column({ type: 'boolean', default: true })
  incident_status: boolean;

  @Order()
  @Column()
  action_category: string;

  @Order()
  @Column()
  action_type: string;

  @Order()
  @Column({ nullable: true })
  cta_type?: string;

  @Order()
  @Column({ nullable: true })
  remarks?: string;

  @Order()
  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
