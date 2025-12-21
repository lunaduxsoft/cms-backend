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
import { CaseWorkflowUpdateRuleEntity } from './case-workflow-update-rule.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';

@Entity('case_workflow_update_condition')
@Unique(['sequence_order', 'case_workflow_update'])
export class CaseWorkflowUpdateConditionEntity {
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
  @Column({ type: 'int' })
  sequence_order: number;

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
  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_type_id?: Uuid;

  @ManyToOne(() => FormTypeEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_type_id',
    referencedColumnName: 'id',
  })
  form_type?: FormTypeEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  form_id?: Uuid;

  @ManyToOne(() => FormEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_id',
    referencedColumnName: 'id',
  })
  form?: FormEntity;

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
