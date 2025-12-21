import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { Logger } from '@nestjs/common';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { SystemNotificationService } from './system-notification.service';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { TenantConnectionService } from 'src/api/multi-tenancy/tenant-connection.service';

@Processor('systemNotificationQueue')
export class SystemNotificationQueueService extends WorkerHost {
  private readonly logger = new Logger(SystemNotificationQueueService.name);

  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
    private readonly systemNotificationService: SystemNotificationService,
  ) {
    super();
  }

  async process(
    job: Job<{
      tenantSchema: string;
      recipients: Uuid[];
      subject: string;
      body: string;
    }>,
  ) {
    const { tenantSchema, recipients, subject, body } = job.data;
    const tenantConnection: DataSource =
      await this.tenantConnectionService.createTenantConnection(tenantSchema);

    try {
      await this.systemNotificationService.createSystemNotification(
        {
          user_ids: recipients,
          subject,
          body,
        },
        tenantConnection,
        null,
      );
    } catch (error) {
      logError('Failed to trigger system notification ', this.logger, error);
    }
  }
}
