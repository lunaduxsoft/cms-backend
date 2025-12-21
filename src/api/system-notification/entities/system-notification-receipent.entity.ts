import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import {
  BaseEntity,
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { SystemNotificationEntity } from './system-notification.entity';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Entity('system_notification_recepient')
export class SystemNotificationRecepientEntity {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column({ type: 'uuid' })
  system_notification_id: Uuid;

  @ManyToOne(() => SystemNotificationEntity, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'system_notification_id' })
  system_notification: SystemNotificationEntity;

  @Order()
  @Column({ type: 'uuid' })
  user_id: Uuid;

  @ManyToOne(() => UserEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @Column({ default: false })
  is_read: boolean;

  @Column({ type: 'timestamptz', nullable: true })
  read_at?: Date;

  @Column({ type: 'timestamptz', default: () => 'now()' })
  created_at: Date;
}
