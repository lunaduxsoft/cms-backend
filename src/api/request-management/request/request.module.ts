import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { RequestCreationService } from './services/request-creation.service';
import { ApprovalWorkflowManagerModule } from '../request-approval-workflow-manager/approval-workflow-manager.module';
import { FormSubmissionUtilsModule } from 'src/api/form-submission-module/form-submission-utils/form-submission-utils.module';
import { RequestService } from './services/request.service';
import { RequestListFetchService } from './services/request-list-fetch.service';
import { RequestListService } from './services/request-list.service';
import { RequestController } from './request.controller';
import { RequestAuditTrailModule } from '../request-audit-trail/request-audit-trail.module';
import { RequestWorkflowRulesProcessorModule } from 'src/api/request-management-workspace/request-workflow/request-workflow-rules-processor/request-workflow-rules-processor.module';
import { RequestSubmissionListener } from './listeners/request-submission.listener';
import { RequestUpdatedListener } from './listeners/request-updated.listener';
import { RequestSubmissionEvent } from './events/request-submission.event';
import { RequestUpdatedEvent } from './events/request-updated.event';
import { RequestDocumentModule } from '../request-document/request-document.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    ApprovalWorkflowManagerModule,
    FormSubmissionUtilsModule,
    RequestAuditTrailModule,
    RequestWorkflowRulesProcessorModule,
    RequestDocumentModule,
  ],
  providers: [
    RequestCreationService,
    RequestService,
    RequestListService,
    RequestListFetchService,
    RequestSubmissionEvent,
    RequestUpdatedEvent,
    RequestSubmissionListener,
    RequestUpdatedListener,
  ],
  controllers: [RequestController],
})
export class RequestModule {}
