import { CaseSubStatusTatTrackerEntity } from 'src/api/case-management/case-tat/entities/case-sub-status-tat-tracker.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { TatType } from 'src/constants/enums/case-management/tat.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseTatExtensionApprovalEntity } from './case-tat-extension-approval.entity';
import { CaseWorkflowUserTatEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-user-tat.entity';

@Entity('case_tat_extension_request')
export class CaseTatExtensionRequestEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'text' })
  tat_type: TatType;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'case_id',
    referencedColumnName: 'id',
  })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_sub_status_tat_tracker_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseSubStatusTatTrackerEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'case_sub_status_tat_tracker_id',
    referencedColumnName: 'id',
  })
  case_sub_status_tat_tracker?: CaseSubStatusTatTrackerEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_user_tat_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUserTatEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({
    name: 'case_user_tat_id',
    referencedColumnName: 'id',
  })
  case_user_tat?: CaseWorkflowUserTatEntity;

  @Order()
  @Column({ type: 'uuid' })
  requested_from_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'requested_from_user_id', referencedColumnName: 'id' })
  requested_from_user: UserEntity;

  @Column()
  tat_extension_days: number;

  @Column()
  requester_remark: string;

  @Column({ type: 'timestamptz', default: () => 'NOW()' })
  requested_at: Date;

  @Order()
  @OneToMany(
    () => CaseTatExtensionApprovalEntity,
    (approval) => approval.tat_extension_request,
  )
  tat_extension_approval: CaseTatExtensionApprovalEntity[];
}
