import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MailService } from '../mail.service';
import pLimit from 'p-limit';
import { DataSource } from 'typeorm';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';

@Processor('emailNotificationQueue', { concurrency: 3 })
export class EmailNotificationQueueService extends WorkerHost {
  private readonly logger = new Logger(EmailNotificationQueueService.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly mailService: MailService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      recipients: string[];
      subject: string;
      body: string;
    }>,
  ) {
    const { tenantSchema, recipients, subject, body } = job.data;
    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);
    try {
      const limit = pLimit(3);

      const emailPromises = recipients.map((recipient) =>
        limit(async () => {
          try {
            await this.mailService.sendMail(
              recipient,
              subject,
              body,
              tenantConnection,
            );
            this.logger.log(`Email sent to ${recipient}`);
          } catch (error) {
            logError(
              `Failed to send email to ${recipient}`,
              this.logger,
              error,
            );
          }
        }),
      );

      await Promise.all(emailPromises);
    } catch (error) {
      logError(`Job ${job.id} failed`, this.logger, error);
      throw error;
    }
  }
}
