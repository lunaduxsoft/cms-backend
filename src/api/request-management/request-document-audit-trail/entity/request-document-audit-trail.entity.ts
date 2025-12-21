import { RequestEntity } from '../../request/entities/request.entity';
import { Uuid } from 'src/common/types/common.type';
import { ActionType } from 'src/constants/enums/audit-trail.enums';
import { RequestDocumentType } from 'src/constants/enums/request-management/request.enum';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  JoinColumn,
  CreateDateColumn,
} from 'typeorm';

@Entity('request_document_audit_trail')
export class RequestDocumentAuditTrailEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  request_id: Uuid;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id', referencedColumnName: 'id' })
  request: RequestEntity;

  @Order()
  @Column({ type: 'text' })
  request_document_type: RequestDocumentType;

  @Order()
  @Column({ type: 'text' })
  action_type: ActionType;

  @Order()
  @Column()
  filename: string;

  @Order()
  @Column({ nullable: true })
  key: string; // storage key on S3 or MinIO

  @Order()
  @Column()
  mimetype: string;

  @Column()
  performed_by_user: string;

  @Order()
  @CreateDateColumn({ type: 'timestamptz' })
  uploaded_at: Date;
}
