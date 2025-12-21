import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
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
import { ChartsComponentRulesEntity } from './charts-component-rules.entity';
import {
  AnalyticsGroupingType,
  AnalyticsSortByType,
  AnalyticsGroupingColumnType,
} from 'src/constants/enums/analytics.enums';
import { AnalyticsComponentEntity } from '../../dynamic-analytics/entities/analytics-component.entity';

@Entity('charts_analytics_component')
export class ChartsAnalyticsComponentEntity extends BaseModel {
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
  charts_measure: string;

  @Order()
  @Column({ nullable: true })
  charts_measure_subtype: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  grouping_type: AnalyticsGroupingType;

  @Order()
  @Column({ nullable: true })
  grouping_column_name: string;

  @Order()
  @Column({ nullable: true })
  grouping_column_id: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  grouping_column_type: AnalyticsGroupingColumnType;

  @Order()
  @Column({ nullable: true })
  grouping_form_field_id: Uuid;

  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'grouping_form_field_id',
    referencedColumnName: 'id',
  })
  grouping_form_field?: FormFieldEntity;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  grouping_custom_from_date: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  grouping_custom_to_date: Date;

  @Order()
  @Column({ type: 'text', nullable: true })
  grouping_stacked_type: AnalyticsGroupingType;

  @Order()
  @Column({ nullable: true })
  grouping_stacked_column_name: string;

  @Order()
  @Column({ nullable: true })
  grouping_stacked_column_id: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  grouping_stacked_column_type: AnalyticsGroupingColumnType;

  @Order()
  @Column({ nullable: true })
  grouping_stacked_form_field_id: Uuid;

  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @Order()
  @JoinColumn({
    name: 'grouping_stacked_form_field_id',
    referencedColumnName: 'id',
  })
  grouping_stacked_form_field?: FormFieldEntity;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  grouping_stacked_custom_from_date: Date;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  grouping_stacked_custom_to_date: Date;

  @Order()
  @Column({ type: 'text', nullable: true })
  sort_by: AnalyticsSortByType;

  @Order()
  @Column({ type: 'int', nullable: true })
  maximum_grouping: number;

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

  @OneToMany(
    () => ChartsComponentRulesEntity,
    (rule) => rule.charts_component,
    { cascade: true },
  )
  charts_component_rules: ChartsComponentRulesEntity[];

  @OneToOne(
    () => AnalyticsComponentEntity,
    (analyticsComponent) => analyticsComponent.charts_component,
    { onDelete: 'CASCADE' },
  )
  analytics_component: AnalyticsComponentEntity;
}
