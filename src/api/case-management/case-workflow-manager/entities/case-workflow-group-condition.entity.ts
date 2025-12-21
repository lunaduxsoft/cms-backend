import { Uuid } from 'src/common/types/common.type';
import {
  RulesLogicalOperator,
  DBFields,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { CaseWorkflowGroupLevelEntity } from './case-workflow-group-level.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';

@Entity('case_workflow_group_condition')
export class CaseWorkflowGroupConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_group_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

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
  @Column({ type: 'uuid', nullable: true })
  workflow_group_condition_id: Uuid;
}
