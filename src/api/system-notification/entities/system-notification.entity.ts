import { Uuid } from 'src/common/types/common.type';
import { Order } from 'src/infra/database/decorators/order.decorator';
import { BaseModel } from 'src/infra/database/models/base.model';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { SystemNotificationRecepientEntity } from './system-notification-receipent.entity';

@Entity('system_notification')
export class SystemNotificationEntity extends BaseModel {
  @Order()
  @PrimaryGeneratedColumn('uuid')
  id: Uuid;

  @Order()
  @Column()
  subject: string;

  @Order()
  @Column()
  body: string;

  @OneToMany(
    () => SystemNotificationRecepientEntity,
    (recipient) => recipient.system_notification,
  )
  system_notification_recepient: SystemNotificationRecepientEntity[];
}
