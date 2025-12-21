import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity';
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { KPIComponentRulesEntity } from './kpi-component-rules.entity';
import {
  AnalyticsCompareToType,
  AnalyticsDurationType,
} from 'src/constants/enums/analytics.enums';
import { AnalyticsComponentEntity } from '../../dynamic-analytics/entities/analytics-component.entity';

@Entity('kpi_analytics_component')
export class KPIAnalyticsComponentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  graph_type: string;

  @Order()
  @Column()
  name: string;

  @Order()
  @Column()
  kpi_metric: string;

  @Order()
  @Column({ nullable: true })
  kpi_metric_subtype: string;

  @Order()
  @Column({ type: 'text' })
  duration_type: AnalyticsDurationType;

  @Order()
  @Column({ nullable: true })
  duration_column_name: string;

  @Order()
  @Column({ nullable: true })
  duration_form_field_id: Uuid;

  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'duration_form_field_id',
    referencedColumnName: 'id',
  })
  duration_form_field?: FormFieldEntity;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  duration_custom_from_date: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  duration_custom_to_date: Date;

  @Order()
  @Column({ type: 'text', nullable: true })
  compare_type: AnalyticsCompareToType;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  compare_from_date: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  compare_to_date: Date;

  @Order()
  @Column({ nullable: true })
  compare_objective: string;

  @Order()
  @Column({ nullable: true })
  criteria_pattern: string;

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

  @OneToMany(() => KPIComponentRulesEntity, (rule) => rule.kpi_component, {
    onDelete: 'CASCADE',
  })
  kpi_component_rules: KPIComponentRulesEntity[];

  @OneToOne(
    () => AnalyticsComponentEntity,
    (analyticsComponent) => analyticsComponent.kpi_component,
    { cascade: true },
  )
  analytics_component: AnalyticsComponentEntity;
}
