import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseAuditTrailModule } from '../case-management/case-audit-trail/case-audit-trail.module';
import { CaseNoticeService } from './case-notice.service';
import { CaseNoticeController } from './case-notice.controller';
import { StorageProviderModule } from '../storage-provider/storage-provider.module';
// import { EmailTemplateModule } from '../email-template/email-template.module';

@Module({
  imports: [TenantModule, CaseAuditTrailModule, StorageProviderModule],
  controllers: [CaseNoticeController],
  providers: [CaseNoticeService],
})
export class CaseNoticeModule {}
