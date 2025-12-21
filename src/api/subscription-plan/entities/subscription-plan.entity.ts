import { ClientEntity } from 'src/api/client-setup/entities/client.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';
import { Uuid } from 'src/common/types/common.type';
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

@Entity('subscription_plan')
export class SubscriptionPlanEntity extends BaseModel {
  @Order(1)
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order(2)
  @Column({ unique: true })
  name: string;

  @Order(3)
  @Column()
  description: string;

  @Order(4)
  @Column({ default: true })
  status: boolean;

  @Order(5)
  @ManyToOne(() => UserEntity, (user) => user.id)
  @JoinColumn({ name: 'created_by' })
  created: UserEntity;

  @Order(6)
  @ManyToOne(() => UserEntity, (user) => user.id, { nullable: true })
  @JoinColumn({ name: 'updated_by' })
  updated: UserEntity;

  @Order(7)
  @OneToMany(() => ClientEntity, (client) => client.subscription_plan)
  clients: ClientEntity[];
}
