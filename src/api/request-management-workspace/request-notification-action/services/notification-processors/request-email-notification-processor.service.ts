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
import { RequestPlaceholderResolver } from '../request-placeholder-resolver.service';
import { RequestEntity } from 'src/api/request-management/request/entities/request.entity';
import { RequestNotificationActionDto } from '../../dto/request-notification-action.dto';
import { RequestNotificationRecepientResolverService } from '../request-notification-target-resolver.service';

@Injectable()
export class RequestEmailNotificationProcessorService {
  private readonly logger = new Logger(
    RequestEmailNotificationProcessorService.name,
  );

  constructor(
    private readonly requestNotificationTargetResolver: RequestNotificationRecepientResolverService,
    @InjectQueue('emailNotificationQueue') private readonly emailQueue: Queue,
    private readonly requestPlaceholderResolver: RequestPlaceholderResolver,
  ) {}

  async queueEmail(
    tenantConnection: DataSource,
    requestId: Uuid,
    requestData: RequestEntity,
    action: RequestNotificationActionDto,
  ) {
    try {
      const emails =
        await this.requestNotificationTargetResolver.resolveEmailTargets(
          tenantConnection,
          requestId,
          action,
        );

      if (!emails.length) return;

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

      await this.emailQueue.add('sendEmailNotification', {
        tenantSchema: tenantSchema,
        recipients: emails,
        subject: resolvedSubject,
        body: resolvedBody,
      });
    } catch (error) {
      logError('Error sending request email notifications', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to send request email notifications',
      );
    }
  }
}
