import { CaseSubStatusEntity } from 'src/api/case-management-workspace/case-sub-status/entities/case-sub-status.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { Uuid } from 'src/common/types/common.type';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';

@Entity('case_sub_status_tat_tracker')
export class CaseSubStatusTatTrackerEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  case_sub_status_id: Uuid;

  @Order()
  @ManyToOne(() => CaseSubStatusEntity)
  @JoinColumn({
    name: 'case_sub_status_id',
    referencedColumnName: 'id',
  })
  case_sub_status: CaseSubStatusEntity;

  @Order()
  @Column()
  tat_days: number;

  @Column({ type: 'timestamptz' })
  case_tat_action_date: Date;

  @Column({ type: 'timestamptz' })
  tat_due_date: Date;

  @Column({
    type: 'text',
    default: TatStatus.PENDING,
  })
  tat_status: TatStatus;

  @Column({ type: 'timestamptz', nullable: true })
  resolved_at: Date;

  @Order(9999)
  @CreateDateColumn({
    type: 'timestamptz',
    default: () => 'NOW()',
    nullable: false,
  })
  created_at: Date;
}
