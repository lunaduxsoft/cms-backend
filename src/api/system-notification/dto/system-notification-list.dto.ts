import { Expose, Type } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';

class SystemNotificationRecepient {
  @Expose()
  id: Uuid;

  @Expose()
  is_read: boolean;

  @Expose()
  @Type(() => Date)
  read_at: Date;

  @Expose()
  @Type(() => Date)
  created_at: Date;
}

export class SystemNotificationListDto {
  @Expose()
  id: Uuid;

  @Expose()
  subject: string;

  @Expose()
  body: string;

  @Expose()
  @Type(() => SystemNotificationRecepient)
  system_notification_recepient: SystemNotificationRecepient;
}
