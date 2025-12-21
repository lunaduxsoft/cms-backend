import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { RequestNotificationRecepientResolverService } from '../request-notification-target-resolver.service';
import { RequestPlaceholderResolver } from '../request-placeholder-resolver.service';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { RequestNotificationActionDto } from '../../dto/request-notification-action.dto';

@Injectable()
export class RequestSystemNotificationProcessorService {
  private readonly logger = new Logger(
    RequestSystemNotificationProcessorService.name,
  );

  constructor(
    private readonly requestNotificationRecepienResolver: RequestNotificationRecepientResolverService,
    @InjectQueue('systemNotificationQueue')
    private readonly systemNotificationQueue: Queue,
    private readonly requestPlaceholderResolver: RequestPlaceholderResolver,
  ) {}

  async queueSystemNotification(
    tenantConnection: DataSource,
    requestId: Uuid,
    requestData: RequestEntity,
    action: RequestNotificationActionDto,
  ) {
    try {
      const userIds =
        await this.requestNotificationRecepienResolver.resolveUserIds(
          tenantConnection,
          requestId,
          action,
        );

      if (!userIds.length) return;

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      const resolvedSubject =
        this.requestPlaceholderResolver.resolveRequestPlaceholders(
          action.subject,
          requestData,
          tenantSchema,
        );

      const resolvedBody =
        this.requestPlaceholderResolver.resolveRequestPlaceholders(
          action.body,
          requestData,
          tenantSchema,
        );

      await this.systemNotificationQueue.add('sendSystemNotification', {
        tenantSchema,
        recipients: userIds,
        subject: resolvedSubject,
        body: resolvedBody,
      });
    } catch (error) {
      logError('Error triggering system notifications', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to trigger system notifications',
      );
    }
  }
}
