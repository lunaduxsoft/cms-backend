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
import { CaseEntity } from 'src/api/case-management/case/entities/case.entity';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { CaseNotificationActionDto } from '../../dto/case-notification-action.dto';
import { CaseNotificationRecepientResolverService } from '../case-notification-target-resolver.service';
import { CasePlaceholderResolver } from '../case-placeholder-resolver.service';

@Injectable()
export class CaseEmailNotificationProcessorService {
  private readonly logger = new Logger(
    CaseEmailNotificationProcessorService.name,
  );

  constructor(
    private readonly caseNotificationRecepienResolver: CaseNotificationRecepientResolverService,
    @InjectQueue('emailNotificationQueue') private readonly emailQueue: Queue,
    private readonly casePlaceholderResolver: CasePlaceholderResolver,
  ) {}

  async queueEmail(
    tenantConnection: DataSource,
    caseId: Uuid,
    caseData: CaseEntity,
    action: CaseNotificationActionDto,
  ) {
    try {
      const emails =
        await this.caseNotificationRecepienResolver.resolveCaseEmailTargets(
          tenantConnection,
          caseId,
          action,
        );

      if (!emails.length) return;

      const resolvedSubject = this.casePlaceholderResolver.resolvePlaceholders(
        action.subject,
        caseData,
      );

      const resolvedBody = this.casePlaceholderResolver.resolvePlaceholders(
        action.body,
        caseData,
      );

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      await this.emailQueue.add('sendEmailNotification', {
        tenantSchema: tenantSchema,
        recipients: emails,
        subject: resolvedSubject,
        body: resolvedBody,
      });
    } catch (error) {
      logError('Error sending case email notifications', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to send case email notifications',
      );
    }
  }
}
