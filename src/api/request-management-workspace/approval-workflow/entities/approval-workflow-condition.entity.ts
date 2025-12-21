import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ApprovalWorkflowEntity } from './approval-workflow.entity';
import { RuleType } from 'aws-sdk/clients/clouddirectory';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import {
  RulesLogicalOperator,
  DBFields,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';

@Entity('approval_workflow_condition')
export class ApprovalWorkflowConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  approval_workflow_id: Uuid;

  @Order()
  @ManyToOne(() => ApprovalWorkflowEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'approval_workflow_id' })
  approval_workflow: ApprovalWorkflowEntity;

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
