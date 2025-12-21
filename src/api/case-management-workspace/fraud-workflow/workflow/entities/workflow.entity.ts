import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowTriggerEvent } from 'src/constants/enums/case-management/fraud-workflow.enums';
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
import { WorkflowRulesEntity } from '../../workflow-rules/entities/workflow-rules.entity';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';

@Entity('workflow')
export class WorkflowEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text', nullable: true })
  trigger_event: WorkflowTriggerEvent;

  @Order()
  @Column({ nullable: true })
  criteria_pattern: string;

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

  @OneToMany(() => WorkflowRulesEntity, (rule) => rule.workflow, {
    onDelete: 'CASCADE',
  })
  workflow_rules: WorkflowRulesEntity[];

  @OneToMany(() => WorkflowGroupLevelEntity, (group) => group.workflow, {
    onDelete: 'CASCADE',
  })
  workflow_group_level: WorkflowGroupLevelEntity[];
}
