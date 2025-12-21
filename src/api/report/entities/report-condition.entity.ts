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
import { ReportEntity } from './report.entity';
import {
  RulesLogicalOperator,
  RulesOperator,
} from 'src/constants/enums/rule-conditions.enums';
import { ReportDBFields } from 'src/constants/enums/system.enums';

@Entity('report_condition')
@Unique(['report', 'sequence_order'])
export class ReportConditionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => ReportEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report: ReportEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;

  @Order()
  @Column({ type: 'text' })
  logical_operator: RulesLogicalOperator;

  @Order()
  @Column({ type: 'text', nullable: true })
  column_name: ReportDBFields;

  @Order()
  @Column({ nullable: true })
  column_id: string;

  @Order()
  @Column({ type: 'text' })
  operator: RulesOperator;

  @Order()
  @Column({ type: 'text', array: true })
  values: string[];
}
