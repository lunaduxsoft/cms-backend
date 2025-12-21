import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';

import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseStatusEntity } from 'src/api/masters/case-status/entities/case-status.entity';
import { CaseSubStatusTatTrackerEntity } from 'src/api/case-management/case-tat/entities/case-sub-status-tat-tracker.entity';

@Entity('sub_status')
export class CaseSubStatusEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_status_id: Uuid;

  @ManyToOne(() => CaseStatusEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_status_id' })
  case_status: CaseStatusEntity;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ nullable: true })
  tat_days: number;

  @Order()
  @Column({ default: true })
  is_active: boolean;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;

  @Order()
  @OneToMany(
    () => CaseSubStatusTatTrackerEntity,
    (casSubStatus) => casSubStatus.case_sub_status,
  )
  case_sub_status_tat_tracker: CaseSubStatusTatTrackerEntity[];
}
