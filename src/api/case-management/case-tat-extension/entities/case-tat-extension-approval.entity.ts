import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseTatExtensionRequestEntity } from './case-tat-extension-request.entity';
import { TatApprovalStatus } from 'src/constants/enums/case-management/tat.enums';

@Entity('case_tat_extension_approval')
export class CaseTatExtensionApprovalEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Column({ type: 'uuid' })
  tat_extension_request_id: Uuid;

  @ManyToOne(() => CaseTatExtensionRequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'tat_extension_request_id' })
  tat_extension_request: CaseTatExtensionRequestEntity;

  @Column({ type: 'uuid' })
  approver_user_id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'approver_user_id', referencedColumnName: 'id' })
  approver_user: UserEntity;

  @Order()
  @Column({
    type: 'text',
    default: TatApprovalStatus.PENDING,
  })
  status: TatApprovalStatus;

  @Order()
  @Column({ nullable: true })
  approver_remark: string;

  @Order()
  @Column({ type: 'timestamptz', nullable: true })
  approved_at: Date;
}
