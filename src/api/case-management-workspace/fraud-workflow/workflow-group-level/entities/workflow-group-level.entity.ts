import { GroupEntity } from 'src/api/teams/groups/entities/group.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { ExecuteGroupAction } from 'src/constants/enums/case-management/fraud-workflow.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { WorkflowGroupConfigDto } from '../dto/workflow-group-config.dto';
import { WorkflowGroupConditionEntity } from '../../workflow-group-condition/entities/workflow-group-condition.entity';
import { WorkflowGroupDefaultCtaEntity } from '../../workflow-group-default-cta/entities/workflow-group-default-cta.entity';
import { WorkflowGroupDocumentEntity } from '../../workflow-group-documents/entities/workflow-group-documents.entity';
import { WorkflowUserLevelEntity } from '../../workflow-user-level/entities/workflow-user-level.entity';
import { WorkflowUserLevelTatEntity } from '../../workflow-user-tat/entities/workflow-user-tat.entity';
import { DEFAULT_WORKFLOW_GROUP_CONFIG } from '../dto/workflow-group-default-config.dto';
import { WorkflowEntity } from '../../workflow/entities/workflow.entity';

@Entity('workflow_group_level')
@Unique(['workflow', 'sequence_order'])
export class WorkflowGroupLevelEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => WorkflowEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'workflow_id' })
  workflow: WorkflowEntity;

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
  @Column({ type: 'text', nullable: true })
  execute_group_action: ExecuteGroupAction;

  @Order()
  @Column('jsonb', {
    default: () => `'${JSON.stringify(DEFAULT_WORKFLOW_GROUP_CONFIG)}'::jsonb`,
    nullable: true,
  })
  config?: WorkflowGroupConfigDto;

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

  @OneToMany(
    () => WorkflowUserLevelEntity,
    (userLevel) => userLevel.workflow_group,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_user_level: WorkflowUserLevelEntity[];

  @OneToMany(
    () => WorkflowUserLevelTatEntity,
    (userLevelTat) => userLevelTat.workflow_group,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_user_level_tat: WorkflowUserLevelTatEntity[];

  @OneToMany(
    () => WorkflowGroupConditionEntity,
    (groupCondition) => groupCondition.workflow_group,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_group_condition: WorkflowGroupConditionEntity[];

  @OneToMany(
    () => WorkflowGroupDocumentEntity,
    (groupDocument) => groupDocument.workflow_group,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_group_document: WorkflowGroupDocumentEntity[];

  @OneToMany(
    () => WorkflowGroupDefaultCtaEntity,
    (groupCta) => groupCta.workflow_group,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_group_default_cta: WorkflowGroupDefaultCtaEntity[];
}
