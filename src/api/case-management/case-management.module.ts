import { Module } from '@nestjs/common';
import { CaseModule } from './case/case.module';
import { CaseAuditTrailModule } from './case-audit-trail/case-audit-trail.module';
import { CaseBulkUploadModule } from './case-bulk-upload/case-bulk-upload.module';
import { CaseDocumentModule } from './case-document/case-document.module';
import { CaseDownloadModule } from './case-download/case-download.module';
import { CaseRemarkModule } from './case-remark/case-remark.module';
import { CaseTatModule } from './case-tat/case-tat.module';
import { CaseWorkflowExecutionModule } from './case-workflow-execution/case-workflow-execution.module';
import { CaseWorkflowManagerModule } from './case-workflow-manager/case-workflow-manager-module';
import { StaticAnalyticsModule } from './static-analytics/static-analytics.module';
import { CaseCreationUtilsModule } from './case-creation-utils/case-creation-utils.module';
import { CaseFormSubmissionUploadModule } from './case-form-submission-bulk-upload/case-form-submission-upload.module';
import { CaseTatExtensionModule } from './case-tat-extension/case-tat-extension.module';

@Module({
  imports: [
    CaseModule,
    CaseAuditTrailModule,
    CaseBulkUploadModule,
    CaseDocumentModule,
    CaseDownloadModule,
    CaseRemarkModule,
    CaseTatModule,
    CaseTatExtensionModule,
    CaseWorkflowExecutionModule,
    CaseWorkflowManagerModule,
    StaticAnalyticsModule,
    CaseCreationUtilsModule,
    CaseCreationUtilsModule,
    CaseFormSubmissionUploadModule,
  ],
})
export class CaseManagementModule {}
