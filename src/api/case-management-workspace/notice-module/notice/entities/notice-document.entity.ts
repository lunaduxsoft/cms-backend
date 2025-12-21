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
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { NoticeMappingEntity } from './notice-mapping.entity';

@Entity('notice_document')
export class NoticeDocumentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case?: CaseEntity;

  @Order()
  @Column({ type: 'uuid' })
  notice_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => NoticeMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'notice_mapping_id', referencedColumnName: 'id' })
  notice_mapping: NoticeMappingEntity;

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
    name: 'uploaded_by',
    referencedColumnName: 'id',
  })
  uploaded: UserEntity;
}
