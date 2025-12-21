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
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { CaseNotificationActionDto } from '../../dto/case-notification-action.dto';
import { CaseNotificationRecepientResolverService } from '../case-notification-target-resolver.service';
import { CasePlaceholderResolver } from '../case-placeholder-resolver.service';

@Injectable()
export class CaseSystemNotificationProcessorService {
  private readonly logger = new Logger(
    CaseSystemNotificationProcessorService.name,
  );

  constructor(
    private readonly caseNotificationRecepienResolver: CaseNotificationRecepientResolverService,
    @InjectQueue('systemNotificationQueue')
    private readonly systemNotificationQueue: Queue,
    private readonly casePlaceholderResolver: CasePlaceholderResolver,
  ) {}

  async queueSystemNotification(
    tenantConnection: DataSource,
    caseId: Uuid,
    caseData: CaseEntity,
    action: CaseNotificationActionDto,
  ) {
    try {
      const userIds =
        await this.caseNotificationRecepienResolver.resolveUserIds(
          tenantConnection,
          caseId,
          action,
        );

      if (!userIds.length) return;

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      const resolvedSubject = this.casePlaceholderResolver.resolvePlaceholders(
        action.subject,
        caseData,
      );

      const resolvedBody = this.casePlaceholderResolver.resolvePlaceholders(
        action.body,
        caseData,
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
