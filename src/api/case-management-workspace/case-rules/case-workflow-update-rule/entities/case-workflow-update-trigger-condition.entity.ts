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
} from 'typeorm';
import { CaseWorkflowUpdateRuleEntity } from './case-workflow-update-rule.entity';

@Entity('case_workflow_update_trigger_condition')
export class CaseWorkflowUpdateTriggerConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  case_workflow_update_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowUpdateRuleEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_workflow_update_id' })
  case_workflow_update: CaseWorkflowUpdateRuleEntity;

  @Order()
  @Column({ type: 'text', nullable: true })
  rule_type: RuleType;

  @Order()
  @Column({ type: 'text' })
  logical_operator: RulesLogicalOperator;

  @Order()
  @Column({ type: 'text', nullable: true })
  column_name: DBFields;

  @Order()
  @Column({ type: 'text' })
  operator: RulesOperator;

  @Order()
  @Column({ type: 'uuid', array: true })
  values: Uuid[];
}
