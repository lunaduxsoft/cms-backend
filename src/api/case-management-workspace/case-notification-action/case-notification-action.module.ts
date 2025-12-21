import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseNotificationActionService } from './services/case-notification-action.service';
import { MailModule } from 'src/infra/mail/mail.module';
import { CasePlaceholderResolver } from './services/case-placeholder-resolver.service';
import { ConfigModule } from '@nestjs/config';
import { CaseNotificationRecepientResolverService } from './services/case-notification-target-resolver.service';
import { CaseSystemNotificationProcessorService } from './services/notification-processors/case-system-notification-processor.service';
import { SystemNotificationModule } from 'src/api/system-notification/system-notification.module';
import { CaseEmailNotificationProcessorService } from './services/notification-processors/case-email-notification-processor.service';

@Module({
  imports: [TenantModule, SystemNotificationModule, MailModule, ConfigModule],
  providers: [
    CaseNotificationActionService,
    CaseNotificationRecepientResolverService,
    CasePlaceholderResolver,
    CaseSystemNotificationProcessorService,
    CaseEmailNotificationProcessorService,
  ],
  exports: [
    CaseNotificationActionService,
    CaseNotificationRecepientResolverService,
    CasePlaceholderResolver,
    CaseSystemNotificationProcessorService,
    CaseEmailNotificationProcessorService,
  ],
})
export class CaseNotificationActionModule {}
