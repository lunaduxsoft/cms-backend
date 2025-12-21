import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { CaseWorkflowEntity } from './case-workflow.entity';
import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { CaseWorkflowUserLevelEntity } from './case-workflow-user-level.entity';
import { CaseWorkflowGroupConditionEntity } from './case-workflow-group-condition.entity';
import { CaseWorkflowGroupDocumentEntity } from './case-workflow-group-document.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseStepStatusEntity } from 'src/api/case-management/case-workflow-execution/entities/case-step-status.entity';
import { WorkflowGroupConfigDto } from 'src/api/case-management-workspace/fraud-workflow/workflow-group-level/dto/workflow-group-config.dto';

@Entity('case_workflow_group_level')
export class CaseWorkflowGroupLevelEntity {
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
  case_workflow_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_id' })
  case_workflow: CaseWorkflowEntity;

  @Order()
  @Column({ type: 'uuid' })
  group_id: Uuid;

  @Order()
  @ManyToOne(() => GroupEntity)
  @JoinColumn({ name: 'group_id' })
  group: GroupEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ nullable: true })
  criteria_pattern: string;

  @Order()
  @Column({ nullable: true })
  execute_group_action: string;

  @Order()
  @Column('jsonb', {
    nullable: true,
  })
  config?: WorkflowGroupConfigDto;

  @Order()
  @Column({ type: 'uuid' })
  workflow_group_level_id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  latest_case_step_status_id?: Uuid;

  @ManyToOne(() => CaseStepStatusEntity)
  @JoinColumn({
    name: 'latest_case_step_status_id',
    referencedColumnName: 'id',
  })
  latest_case_step_status?: CaseStepStatusEntity;

  @OneToMany(
    () => CaseWorkflowUserLevelEntity,
    (userLevel) => userLevel.case_group_level,
  )
  case_user_level: CaseWorkflowUserLevelEntity[];

  @OneToMany(
    () => CaseWorkflowGroupConditionEntity,
    (groupCondition) => groupCondition.case_group_level,
  )
  case_group_condition: CaseWorkflowGroupConditionEntity[];

  @OneToMany(
    () => CaseWorkflowGroupDocumentEntity,
    (groupDocuments) => groupDocuments.case_group_level,
  )
  case_group_document: CaseWorkflowGroupDocumentEntity[];
}
