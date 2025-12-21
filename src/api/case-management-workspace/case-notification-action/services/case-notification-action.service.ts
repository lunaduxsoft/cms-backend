import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CaseNotificationActionDto } from '../dto/case-notification-action.dto';
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { NotificationActionType } from 'src/constants/enums/system.enums';
import { CaseEmailNotificationProcessorService } from './notification-processors/case-email-notification-processor.service';
import { CaseSystemNotificationProcessorService } from './notification-processors/case-system-notification-processor.service';

@Injectable()
export class CaseNotificationActionService {
  private readonly logger = new Logger(CaseNotificationActionService.name);

  constructor(
    private readonly emailNotificationProcessorService: CaseEmailNotificationProcessorService,
    private readonly systemNotificationProcessorService: CaseSystemNotificationProcessorService,
  ) {}

  async execute(
    tenantConnection: DataSource,
    caseId: Uuid,
    caseData: CaseEntity,
    notificationActions: CaseNotificationActionDto[],
  ) {
    try {
      for (const action of notificationActions) {
        if (!action) continue;
        switch (action.notification_action_type) {
          case NotificationActionType.EMAIL: {
            this.emailNotificationProcessorService.queueEmail(
              tenantConnection,
              caseId,
              caseData,
              action,
            );
            break;
          }
          case NotificationActionType.SYSTEM_NOTIFICATION: {
            this.systemNotificationProcessorService.queueSystemNotification(
              tenantConnection,
              caseId,
              caseData,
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
