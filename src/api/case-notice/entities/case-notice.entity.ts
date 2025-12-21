import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseNoticeDocumentEntity } from './case-notice-document.entity';

@Entity('case_notice')
export class CaseNoticeEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  case_id: Uuid;

  @Order()
  @ManyToOne(() => CaseEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_id', referencedColumnName: 'id' })
  case: CaseEntity;

  @Order()
  @Column({ nullable: true })
  remarks: string;

  @Order(9999)
  @CreateDateColumn({ type: 'timestamptz' })
  issued_at: Date;

  @Order(9999)
  @CreateDateColumn({ type: 'timestamptz', nullable: true })
  due_date: Date;

  //   @Order()
  //   @Column({ type: 'uuid' })
  //   notice_status_id: Uuid;s

  //   @Order()
  //   @ManyToOne(() => NoticeChannelEntity)
  //   @JoinColumn({ name: 'notice_channel_id', referencedColumnName: 'id' })
  //   notice_staus: NoticeChannelEntity;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @ManyToOne(() => UserEntity, { nullable: true })
  @JoinColumn({
    name: 'updated_by',
    referencedColumnName: 'id',
  })
  updated: UserEntity;

  @Order()
  @OneToMany(
    () => CaseNoticeDocumentEntity,
    (caseNoticeDocument) => caseNoticeDocument.case_notice,
  )
  case_notice_document: CaseNoticeDocumentEntity[];
}
