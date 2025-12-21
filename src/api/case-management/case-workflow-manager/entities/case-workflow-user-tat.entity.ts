import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { CaseWorkflowUserLevelEntity } from './case-workflow-user-level.entity';
import { TatStatus } from 'src/constants/enums/case-management/tat.enums';

@Entity('case_workflow_user_tat')
export class CaseWorkflowUserTatEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_user_level_id: Uuid;

  @Order()
  @OneToOne(() => CaseWorkflowUserLevelEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'case_user_level_id', referencedColumnName: 'id' })
  case_user_level: CaseWorkflowUserLevelEntity;

  @Order()
  @Column({ type: 'int' })
  tat_days: number;

  @Column({ type: 'timestamptz', nullable: true })
  tat_due_date: Date;

  @Column({ type: 'timestamptz', nullable: true })
  resolved_at: Date;

  @Column({
    type: 'text',
    default: TatStatus.PENDING,
  })
  tat_status: TatStatus;
}
