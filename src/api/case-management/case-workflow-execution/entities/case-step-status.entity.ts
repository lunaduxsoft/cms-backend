import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';
import { CaseWorkflowUserLevelEntity } from '../../case-workflow-manager/entities/case-workflow-user-level.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { CaseStepStatus } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  JoinColumn,
  ManyToOne,
} from 'typeorm';

@Entity('case_step_status')
// @Unique('unique_case_step_status_combination', [
//   'case_id',
//   'case_group_level_id',
//   'case_user_level_id',
//   'assigned_user_id',
// ])
export class CaseStepStatusEntity {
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
  @Column({ type: 'uuid' })
  case_group_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupLevelEntity)
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_user_level_id?: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUserLevelEntity)
  @JoinColumn({ name: 'case_user_level_id' })
  case_user_level?: CaseWorkflowUserLevelEntity;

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
  step_status: CaseStepStatus;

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
