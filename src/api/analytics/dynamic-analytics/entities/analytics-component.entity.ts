import { Uuid } from 'src/common/types/common.type';
import { AnalyticsComponentType } from 'src/constants/enums/analytics.enums';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { ChartsAnalyticsComponentEntity } from '../../dynamic-analytics-charts/entities/charts-analytics-component.entity';
import { KPIAnalyticsComponentEntity } from '../../dynamic-analytics-kpi/entities/kpi-analytics-component.entity';

@Entity('analytics_component')
export class AnalyticsComponentEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'text', nullable: true })
  component_type: AnalyticsComponentType;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  kpi_component_id: Uuid;

  @OneToOne(
    () => KPIAnalyticsComponentEntity,
    (kpi) => kpi.analytics_component,
    {
      onDelete: 'CASCADE',
      nullable: true,
    },
  )
  @JoinColumn({ name: 'kpi_component_id' }) // maps this FK to KPI table
  kpi_component: KPIAnalyticsComponentEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  chart_component_id: Uuid;

  @OneToOne(
    () => ChartsAnalyticsComponentEntity,
    (charts) => charts.analytics_component,
    {
      onDelete: 'CASCADE',
      nullable: true,
    },
  )
  @JoinColumn({ name: 'chart_component_id' })
  charts_component: ChartsAnalyticsComponentEntity;
}
