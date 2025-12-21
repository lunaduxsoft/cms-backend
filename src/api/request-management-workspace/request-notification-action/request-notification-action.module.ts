import { forwardRef, Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestNotificationActionService } from './services/request-notification-action.service';
import { MailModule } from 'src/infra/mail/mail.module';
import { ConfigModule } from '@nestjs/config';
import { RequestNotificationRecepientResolverService } from './services/request-notification-target-resolver.service';
import { SystemNotificationModule } from 'src/api/system-notification/system-notification.module';
import { RequestPlaceholderResolver } from './services/request-placeholder-resolver.service';
import { RequestSystemNotificationProcessorService } from './services/notification-processors/request-system-notification-processor.service';
import { RequestEmailNotificationProcessorService } from './services/notification-processors/request-email-notification-processor.service';

@Module({
  imports: [TenantModule, SystemNotificationModule, MailModule, ConfigModule],
  providers: [
    RequestNotificationActionService,
    RequestNotificationRecepientResolverService,
    RequestPlaceholderResolver,
    RequestSystemNotificationProcessorService,
    RequestEmailNotificationProcessorService,
  ],
  exports: [
    RequestNotificationActionService,
    RequestNotificationRecepientResolverService,
    RequestPlaceholderResolver,
    RequestSystemNotificationProcessorService,
    RequestEmailNotificationProcessorService,
  ],
})
export class RequestNotificationActionModule {}
