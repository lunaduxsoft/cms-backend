import { Uuid } from 'src/common/types/common.type';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { CaseWorkflowTimeTriggerRuleEntity } from './case-workflow-time-trigger-rule.entity';

@Entity('case_workflow_time_trigger_condition')
@Unique(['sequence_order', 'case_workflow_time_trigger'])
export class CaseWorkflowTimeTriggerConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_time_trigger_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowTimeTriggerRuleEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'case_workflow_time_trigger_id' })
  case_workflow_time_trigger: CaseWorkflowTimeTriggerRuleEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text' })
  logical_operator: RulesLogicalOperator;

  @Order()
  @Column({ type: 'text', nullable: true })
  rule_type: RuleType;

  @Order()
  @Column({ type: 'text', nullable: true })
  column_name: DBFields;

  @Order()
  @Column({ nullable: true })
  column_id: string;

  @Order()
  @Column({ type: 'text' })
  operator: RulesOperator;

  @Order()
  @Column({ type: 'uuid', array: true })
  values: Uuid[];
}
