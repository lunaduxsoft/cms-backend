import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { BulkUploadSummaryLogEntity } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/entities/bulk-upload-summary-log.entity';

@Entity('bulk_upload_audit_logs')
export class BulkUploadAuditLogEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  summary_id: Uuid;

  @Order()
  @ManyToOne(() => BulkUploadSummaryLogEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'summary_id' })
  audit_summary: BulkUploadSummaryLogEntity;

  @Order()
  @Column()
  entity_type: string;

  // @Order()
  // @Column({ type: 'jsonb' })
  // row_data: Record<string, any>;

  @Order()
  @Column()
  row_number: number;

  @Order()
  @Column({ type: 'text' })
  error_message: string;
}
