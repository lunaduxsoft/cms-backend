import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { NoticeService } from './services/notice.service';
import { NoticeController } from './notice.controller';
import { NoticeDocumentService } from './services/notice-document.service';
import { CaseAuditTrailModule } from 'src/api/case-management/case-audit-trail/case-audit-trail.module';
import { FormSubmissionRolloverModule } from 'src/api/form-submission-module/form-submission-roll-over/form-submission-rollover.module';
import { FormSubmissionUtilsModule } from 'src/api/form-submission-module/form-submission-utils/form-submission-utils.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { StorageProviderModule } from 'src/api/storage-provider/storage-provider.module';
import { FormSubmissionUpdateModule } from 'src/api/form-submission-module/form-submission-update/form-submission-update.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    FormSubmissionUtilsModule,
    FormSubmissionRolloverModule,
    FormSubmissionUpdateModule,
    StorageProviderModule,
    CaseAuditTrailModule,
  ],
  providers: [NoticeService, NoticeDocumentService],
  controllers: [NoticeController],
})
export class NoticeModule {}
