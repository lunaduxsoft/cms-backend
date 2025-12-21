import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  JoinColumn,
  ManyToOne,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { RequestEntity } from '../../request/entities/request.entity';
import {
  ApprovalLevelCta,
  RequestStatus,
} from 'src/constants/enums/request-management/request.enum';

@Entity('request_audit_trail')
export class RequestAuditTrailEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  request_id: Uuid;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id' })
  request: RequestEntity;

  @Order()
  @Column({ type: 'text', default: RequestStatus.UNSUBMITTED })
  status: RequestStatus;

  @Order()
  @Column({ type: 'uuid' })
  performed_by_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'performed_by_user_id' })
  performed_by_user: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  assigned_to_user_id?: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'assigned_to_user_id' })
  assigned_to_user?: UserEntity;

  @Order()
  @Column({ type: 'text', nullable: true })
  remark?: string;

  @Order()
  @Column()
  action_category: string;

  @Order()
  @Column()
  action_type: string;

  @Order()
  @Column({ type: 'text', nullable: true })
  cta_type?: ApprovalLevelCta;

  @Order()
  @CreateDateColumn({ type: 'timestamptz' })
  created_at: Date;
}
