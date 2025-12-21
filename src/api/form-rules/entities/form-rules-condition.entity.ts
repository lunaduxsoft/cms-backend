import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { FormRulesEntity } from './form-rules.entity';
import {
  DBFields,
  RulesLogicalOperator,
  RulesOperator,
  RuleType,
} from 'src/constants/enums/rule-conditions.enums';

@Entity('form_rule_condition')
// @Unique(['form_rule', 'sequence_order'])
export class FormRulesConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => FormRulesEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_rule_id' })
  form_rule: FormRulesEntity;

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
