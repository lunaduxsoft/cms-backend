import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { FieldEntity } from './field.entity';
import { Uuid } from 'src/common/types/common.type';

import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Unique(['name', 'field'])
@Entity('field_option')
export class FieldOptionEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  name: string;

  @Order()
  @ManyToOne(() => FieldEntity, (f) => f.options, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'field_id', referencedColumnName: 'id' })
  field: FieldEntity;

  @Order()
  @Column({ default: true })
  is_active: boolean;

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
}
