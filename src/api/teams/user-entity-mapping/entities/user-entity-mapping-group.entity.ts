import { Uuid } from 'src/common/types/common.type';
import {
  Entity,
  PrimaryGeneratedColumn,
  ManyToOne,
  JoinColumn,
  Column,
  OneToMany,
} from 'typeorm';
import { UserEntityMappingEntity } from './user-entity-mapping.entity';
import { BaseModel } from 'src/infra/database/models/base.model';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { UserEntity } from '../../users/entities/user.entity';

@Entity('user_entity_mapping_group')
export class UserEntityMappingGroupEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Order()
  @Column({ type: 'uuid' })
  user_id: Uuid;

  @Order()
  @OneToMany(
    () => UserEntityMappingEntity,
    (mapping) => mapping.user_entity_mapping_group,
  )
  user_entity_mapping: UserEntityMappingEntity[];

  @Order()
  @ManyToOne(() => UserEntity)
  @JoinColumn({ name: 'created_by', referencedColumnName: 'id' })
  created: UserEntity;
}
