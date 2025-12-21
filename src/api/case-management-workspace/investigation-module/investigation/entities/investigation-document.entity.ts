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
import { InvestigationMappingEntity } from './investigation-mapping.entity';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';

@Entity('investigation_document')
export class InvestigationDocumentEntity extends BaseModel {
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
  investigation_mapping_id: Uuid;

  @Order()
  @ManyToOne(() => InvestigationMappingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'investigation_mapping_id', referencedColumnName: 'id' })
  investigation_mapping: InvestigationMappingEntity;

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
