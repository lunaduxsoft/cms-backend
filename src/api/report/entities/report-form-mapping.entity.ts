import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Index,
} from 'typeorm';
import { ReportEntity } from './report.entity'; // Assuming relative path
import { FormTypeEntity } from 'src/api/masters/form-type/entities/form-type.entity'; // Assuming path
import { FormEntity } from 'src/api/forms-and-fields/form/entities/form.entity'; // Assuming path

// Note: Using a composite index ensures no duplicate report/form/form_type entries.
@Entity('report_form_mapping')
@Index(['report', 'form', 'form_type'], { unique: true }) // Ensures uniqueness
export class ReportFormMappingEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  // --- Relationship 1: Back to the main Report ---
  @Order()
  @ManyToOne(() => ReportEntity, { onDelete: 'CASCADE' }) // Cascade delete: if report is deleted, mapping is deleted
  @JoinColumn({ name: 'report_id' })
  report: ReportEntity;

  // --- Relationship 2: The specific Form chosen ---
  @Order()
  @ManyToOne(() => FormEntity)
  @JoinColumn({ name: 'form_id' })
  form: FormEntity;

  // --- Relationship 3: The specific Form Type chosen ---
  // NOTE: This might be redundant if Form -> FormType is already a unique relationship,
  // but it's essential for filtering if the report allows multi-form-types.
  @Order()
  @ManyToOne(() => FormTypeEntity)
  @JoinColumn({ name: 'form_type_id' })
  form_type: FormTypeEntity;

  // Optional: Add sequence_order if the order of forms matters in the report context
  // @Order()
  // @Column({ type: 'int', default: 0 })
  // sequence_order: number;
}
