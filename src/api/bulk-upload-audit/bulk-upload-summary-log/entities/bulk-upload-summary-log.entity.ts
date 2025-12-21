import { Uuid } from 'src/common/types/common.type';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
  OneToMany,
} from 'typeorm';
import { BulkUploadAuditLogEntity } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/entities/bulk-upload-audit-log.entity';

@Entity('bulk_upload_summary_logs')
export class BulkUploadSummaryLogEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  entity_type: string;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_form_mapping_id: Uuid;

  @Order()
  @Column()
  total: number;

  @Order()
  @Column({ nullable: true })
  success: number;

  @Order()
  @Column({ nullable: true })
  failed: number;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'uploaded_by' })
  uploaded: UserEntity;

  @Order()
  @CreateDateColumn()
  created_at: Date;

  @OneToMany(
    () => BulkUploadAuditLogEntity,
    (bulkUpload) => bulkUpload.audit_summary,
  )
  bulkUploadAuditLog: BulkUploadAuditLogEntity[];
}
