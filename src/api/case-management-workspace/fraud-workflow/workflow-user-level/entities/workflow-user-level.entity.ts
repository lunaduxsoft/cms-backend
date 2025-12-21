import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { UserLevelAssignedActor } from 'src/constants/enums/case-management/fraud-workflow.enums';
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
import { SetCtaConfigDto } from '../dto/set-cta-config.dto';
import { WorkflowUserLevelTatEntity } from '../../workflow-user-tat/entities/workflow-user-tat.entity';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';
import { WorkflowUserUpdateCaseConfigEntity } from '../../workflow-user-update-case-config/entities/workflow-user-update-case-config.entity';

@Entity('workflow_user_level')
@Unique(['sequence_order', 'workflow_group'])
export class WorkflowUserLevelEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  workflow_group_id: Uuid;

  @Order()
  @ManyToOne(() => WorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workflow_group_id', referencedColumnName: 'id' })
  workflow_group: WorkflowGroupLevelEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ default: true })
  isEnabled: boolean;

  @Order()
  @Column({ type: 'text' })
  assigned_actor: UserLevelAssignedActor;

  @Order()
  @Column({ nullable: true })
  assigned_role?: string;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id', referencedColumnName: 'id' })
  assigned_user?: UserEntity;

  @Order()
  @Column({ type: 'jsonb', nullable: true })
  set_cta_config: SetCtaConfigDto[];

  @Order()
  @Column('text', { array: true, nullable: true })
  set_cta: string[];

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;

  @OneToMany(
    () => WorkflowUserLevelTatEntity,
    (tat) => tat.workflow_user_level,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_user_level_tat: WorkflowUserLevelTatEntity[];

  @OneToMany(
    () => WorkflowUserUpdateCaseConfigEntity,
    (config) => config.workflow_user_level,
    {
      onDelete: 'CASCADE',
    },
  )
  workflow_user_update_case_config: WorkflowUserUpdateCaseConfigEntity[];
}
