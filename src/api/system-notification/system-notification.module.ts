import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { SystemNotificationService } from './services/system-notification.service';
import { BullModule } from '@nestjs/bullmq';
import { SystemNotificationQueueService } from './services/system-notification-queue.service';
import { SystemNotificationController } from './system-notification.controller';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'systemNotificationQueue',
    }),
  ],
  controllers: [SystemNotificationController],
  providers: [SystemNotificationService, SystemNotificationQueueService],
  exports: [SystemNotificationService, BullModule],
})
export class SystemNotificationModule {}
