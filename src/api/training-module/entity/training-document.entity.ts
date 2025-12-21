import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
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
import { TrainingEntity } from './training.entity';

@Entity('training_document')
export class TrainingDocumentEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  training_id: Uuid;

  @Order()
  @ManyToOne(() => TrainingEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'training_id', referencedColumnName: 'id' })
  training: TrainingEntity;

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
