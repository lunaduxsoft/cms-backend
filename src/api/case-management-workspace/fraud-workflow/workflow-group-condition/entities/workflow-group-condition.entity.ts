import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { WorkflowGroupLevelEntity } from '../../workflow-group-level/entities/workflow-group-level.entity';

@Entity('workflow_group_condition')
export class WorkflowGroupConditionEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text' })
  logical_operator: RulesLogicalOperator;

  @Order()
  @Column({ type: 'text', nullable: true })
  column_name: DBFields;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  column_id: Uuid;

  @Order()
  @Column({ type: 'text' })
  operator: RulesOperator;

  @Order()
  @Column({ type: 'uuid', array: true })
  values: Uuid[];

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
  @ManyToOne(() => WorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'workflow_group_id' })
  workflow_group: WorkflowGroupLevelEntity;
}
