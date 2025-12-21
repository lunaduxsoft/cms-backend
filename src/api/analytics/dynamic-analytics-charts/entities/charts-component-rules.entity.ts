import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { ChartsAnalyticsComponentEntity } from './charts-analytics-component.entity';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { RuleType } from 'src/constants/enums/rule-conditions.enums';

@Entity('charts_component_rules')
@Unique(['sequence_order', 'charts_component'])
export class ChartsComponentRulesEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  charts_component_id: Uuid;

  @Order()
  @ManyToOne(() => ChartsAnalyticsComponentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'charts_component_id' })
  charts_component: ChartsAnalyticsComponentEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column()
  logical_operator: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  rule_type: RuleType;

  @Order()
  @Column({ nullable: true })
  column_name: string;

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
  @Column({ type: 'uuid', nullable: true })
  form_field_id: Uuid;

  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'form_field_id',
    referencedColumnName: 'id',
  })
  form_field?: FormFieldEntity;

  @Order()
  @Column({ nullable: true })
  column_id: string;

  @Order()
  @Column()
  operator: string;

  @Order()
  @Column({ type: 'uuid', array: true })
  values: Uuid[];
}
