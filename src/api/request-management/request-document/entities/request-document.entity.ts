import { RequestEntity } from '../../request/entities/request.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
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

@Entity('request_document')
export class RequestDocumentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  request_id: Uuid;

  @Order()
  @Column({ type: 'text' })
  request_document_type: RequestDocumentType;

  @Order()
  @ManyToOne(() => RequestEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'request_id', referencedColumnName: 'id' })
  request: RequestEntity;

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

  @Order()
  @CreateDateColumn({ type: 'timestamptz' })
  uploaded_at: Date;
}
