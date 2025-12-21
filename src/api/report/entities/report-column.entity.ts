import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
} from 'typeorm';
import { ReportEntity } from './report.entity';
import { FormFieldEntity } from 'src/api/forms-and-fields/form-field/entites/form-field.entity';
@Entity('report_column')
export class ReportColumnEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => ReportEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'report_id' })
  report: ReportEntity;

  @Order()
  @ManyToOne(() => FormFieldEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'form_field_id' })
  form_field: FormFieldEntity;

  @Order()
  @Column({ type: 'int' })
  sequence_order: number;
}
