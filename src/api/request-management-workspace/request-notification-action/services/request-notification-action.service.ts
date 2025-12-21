import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RequestNotificationActionDto } from '../dto/request-notification-action.dto';
import { NotificationActionType } from 'src/constants/enums/system.enums';
import { RequestEntity } from '../../../request-management/request/entities/request.entity';
import { RequestSystemNotificationProcessorService } from './notification-processors/request-system-notification-processor.service';
import { RequestEmailNotificationProcessorService } from './notification-processors/request-email-notification-processor.service';

@Injectable()
export class RequestNotificationActionService {
  private readonly logger = new Logger(RequestNotificationActionService.name);

  constructor(
    private readonly emailNotificationProcessorService: RequestEmailNotificationProcessorService,
    private readonly systemNotificationProcessorService: RequestSystemNotificationProcessorService,
  ) {}

  async execute(
    tenantConnection: DataSource,
    requestId: Uuid,
    requestData: RequestEntity,
    notificationActions: RequestNotificationActionDto[],
  ) {
    try {
      for (const action of notificationActions) {
        if (!action) continue;
        switch (action.notification_action_type) {
          case NotificationActionType.EMAIL: {
            this.emailNotificationProcessorService.queueEmail(
              tenantConnection,
              requestId,
              requestData,
              action,
            );
            break;
          }
          case NotificationActionType.SYSTEM_NOTIFICATION: {
            this.systemNotificationProcessorService.queueSystemNotification(
              tenantConnection,
              requestId,
              requestData,
              action,
            );
            break;
          }
          default:
            this.logger.warn(
              `Unsupported notification type: ${action.notification_action_type}`,
            );
        }
      }
    } catch (error) {
      logError('Error triggering notification', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to trigger Notification');
    }
  }
}
