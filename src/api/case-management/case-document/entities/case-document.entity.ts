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
import { CaseWorkflowGroupLevelEntity } from 'src/api/case-management/case-workflow-manager/entities/case-workflow-group-level.entity';
import { CaseWorkflowGroupDocumentEntity } from '../../case-workflow-manager/entities/case-workflow-group-document.entity';

@Entity('case_document')
export class CaseDocumentEntity extends BaseModel {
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
  @Column({ type: 'uuid' })
  case_group_level_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupLevelEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_group_level_id' })
  case_group_level: CaseWorkflowGroupLevelEntity;

  @Order()
  @Column({ type: 'uuid' })
  case_group_document_id: Uuid;

  @Order()
  @ManyToOne(() => CaseWorkflowGroupDocumentEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'case_group_document_id' })
  case_group_document: CaseWorkflowGroupDocumentEntity;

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
