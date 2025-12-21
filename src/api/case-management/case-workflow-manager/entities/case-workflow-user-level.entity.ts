import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
  OneToOne,
} from 'typeorm';
import { CaseWorkflowGroupLevelEntity } from './case-workflow-group-level.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseWorkflowUserTatEntity } from './case-workflow-user-tat.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseStepStatusEntity } from 'src/api/case-management/case-workflow-execution/entities/case-step-status.entity';
import { UserLevelAssignedActor } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { SetCtaConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-user-level/dto/set-cta-config.dto';
import { CaseWorkflowUserUpdateCaseConfigEntity } from './case-workflow-user-case-update-config.entity';

@Entity('case_workflow_user_level')
export class CaseWorkflowUserLevelEntity {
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
  @ManyToOne(() => CaseWorkflowGroupLevelEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text', nullable: true })
  assigned_actor?: UserLevelAssignedActor;

  @Order()
  @Column({ type: 'text', nullable: true })
  assigned_role?: string;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_user_id', referencedColumnName: 'id' })
  assigned_user?: UserEntity;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  set_cta_config: SetCtaConfigDto[];

  @Order()
  @Column({ type: 'uuid' })
  workflow_user_level_id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  latest_case_step_status_id?: Uuid;

  @ManyToOne(() => CaseStepStatusEntity)
  @JoinColumn({
    name: 'latest_case_step_status_id',
    referencedColumnName: 'id',
  })
  latest_case_step_status?: CaseStepStatusEntity;

  @OneToOne(
    () => CaseWorkflowUserTatEntity,
    (userTat) => userTat.case_user_level,
  )
  case_user_tat: CaseWorkflowUserTatEntity[];

  @OneToOne(
    () => CaseWorkflowUserUpdateCaseConfigEntity,
    (userConfig) => userConfig.case_user_level,
  )
  case_user_update_case_config: CaseWorkflowUserUpdateCaseConfigEntity[];

  @OneToMany(
    () => CaseStepStatusEntity,
    (stepStatus) => stepStatus.case_user_level,
  )
  case_step_status: CaseStepStatusEntity;
}
