import { IsBoolean, IsEnum, IsString, IsUUID } from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { NotificationActionType } from 'src/constants/enums/system.enums';

export class CaseNotificationActionDto {
  @IsEnum(NotificationActionType)
  notification_action_type: NotificationActionType;

  @IsBoolean()
  notify_assigned_user: boolean;

  @IsBoolean()
  notify_department_head: boolean;

  @IsUUID('4', { each: true })
  user_ids: Uuid[];

  @IsString({ each: true })
  custom_email: string[];

  @IsString()
  subject: string;

  @IsString()
  body: string;
}
