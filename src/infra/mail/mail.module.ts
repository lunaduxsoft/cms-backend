import { Global, Module } from '@nestjs/common';
import { MailService } from './services/mail.service';
import { ConfigModule } from '@nestjs/config';
import { BullModule } from '@nestjs/bullmq';
import { EmailNotificationQueueService } from './services/notification-queue/email-notification-queue.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { EmailLogModule } from 'src/api/email-log/email-log.module';
@Global()
@Module({
  imports: [
    ConfigModule,
    TenantModule,
    EmailLogModule,
    BullModule.registerQueue({
      name: 'emailNotificationQueue',
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: 'exponential',
          delay: 5000,
        },
      },
    }),
  ],
  providers: [MailService, EmailNotificationQueueService],
  exports: [MailService, BullModule],
})
export class MailModule {}
