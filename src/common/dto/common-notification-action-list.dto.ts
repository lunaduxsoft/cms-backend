import { Expose } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { NotificationActionType } from 'src/constants/enums/system.enums';

export class CommonNotificationActionLiistDto {
  @Expose()
  notification_action_type: NotificationActionType;

  @Expose()
  notify_assigned_user: boolean;

  @Expose()
  notify_department_head: boolean;

  @Expose()
  user_ids: Uuid[];

  @Expose()
  custom_email: string[];

  @Expose()
  subject: string;

  @Expose()
  body: string;
}
