import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseTatExtensionRequestService } from './services/case-tat-extension-request.service';
import { CaseTatExtensionController } from './case-tat-extension.controller';
import { CaseTatExtensionUtilsService } from './services/case-tat-extenstion-utils.service';
import { CaseTatExtensionApprovalService } from './services/case-tat-extension-approval.service';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';
import { CaseTatModule } from '../case-tat/case-tat.module';
import { SystemNotificationModule } from 'src/api/system-notification/system-notification.module';
import { CaseNotificationActionModule } from 'src/api/case-management-workspace/case-notification-action/case-notification-action.module';

@Module({
  imports: [
    SystemNotificationModule,
    TenantModule,
    CaseTatModule,
    CaseAuditTrailModule,
    CaseNotificationActionModule,
    RbacModule,
  ],
  providers: [
    CaseTatExtensionRequestService,
    CaseTatExtensionApprovalService,
    CaseTatExtensionUtilsService,
  ],
  controllers: [CaseTatExtensionController],
})
export class CaseTatExtensionModule {}
