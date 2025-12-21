import { Module } from '@nestjs/common';
import { RequestModule } from './request/request.module';
import { ApprovalWorkflowManagerModule } from './request-approval-workflow-manager/approval-workflow-manager.module';
import { RequestStaticAnalyticsModule } from './static-analytics/static-analytics.module';
import { RequestAuditTrailModule } from './request-audit-trail/request-audit-trail.module';
import { ApprovalExecutionWorkflowModule } from './request-approval-workflow-execution/approval-workflow-execution.module';
import { RequestDocumentModule } from './request-document/request-document.module';
import { RequestDocumentAuditTrailModule } from './request-document-audit-trail/request-document-audit-trail.module';

@Module({
  imports: [
    RequestModule,
    ApprovalWorkflowManagerModule,
    RequestStaticAnalyticsModule,
    RequestAuditTrailModule,
    ApprovalExecutionWorkflowModule,
    RequestDocumentModule,
    RequestDocumentAuditTrailModule,
  ],
})
export class RequestManagementModule {}
