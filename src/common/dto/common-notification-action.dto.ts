import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import { Uuid } from 'src/common/types/common.type';
import { NotificationActionType } from 'src/constants/enums/system.enums';

export class CommonNotificationActionDto {
  @IsNotEmpty()
  @IsEnum(NotificationActionType)
  notification_action_type: NotificationActionType;

  @IsNotEmpty()
  @IsBoolean()
  notify_assigned_user: boolean;

  @IsNotEmpty()
  @IsBoolean()
  notify_department_head: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('4', { each: true })
  user_ids: Uuid[];

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  custom_email: string[];

  @IsNotEmpty()
  @IsString()
  subject: string;

  @IsNotEmpty()
  @IsString()
  body: string;
}
