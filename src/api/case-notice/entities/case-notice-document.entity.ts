import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CaseNoticeEntity } from './case-notice.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('case_notice_document')
export class CaseNoticeDocumentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_notice_id: Uuid;

  @Order()
  @ManyToOne(() => CaseNoticeEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_notice_id', referencedColumnName: 'id' })
  case_notice: CaseNoticeEntity;

  @Order()
  @Column()
  filename: string;

  @Order()
  @Column({ nullable: true })
  key: string; // storage key on S3 or MinIO

  @Order()
  @Column()
  mimetype: string;

  @Order()
  @Column('bigint')
  size: number;

  @Order()
  @Column({ default: false })
  uploaded_via_presigned_url: boolean;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  uploaded: UserEntity;
}
