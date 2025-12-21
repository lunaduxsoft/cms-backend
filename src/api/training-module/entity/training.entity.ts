import { Uuid } from 'aws-sdk/clients/groundstation';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { TrainingDocumentEntity } from './training-document.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('training')
export class TrainingEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ unique: true })
  name: string;

  @Order()
  @Column({ nullable: true })
  description: string;

  @OneToMany(
    () => TrainingDocumentEntity,
    (trainingDocument) => trainingDocument.training,
  )
  training_documents: TrainingDocumentEntity[];

  @Order()
  @Column({ type: 'uuid' })
  created_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;

  @Order()
  @Column({ type: 'uuid', nullable: true })
  updated_by: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'updated_by', referencedColumnName: 'id' })
  updated: UserEntity;
}
