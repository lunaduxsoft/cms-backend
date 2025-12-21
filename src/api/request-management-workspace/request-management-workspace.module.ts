import { Module } from '@nestjs/common';
import { ApprovalWorkflowModule } from './approval-workflow/approval-workflow.module';
import { RequestWorfklowModule } from './request-workflow/request-workflow.module';
import { RequestNotificationActionModule } from './request-notification-action/request-notification-action.module';
import { RequestWorkflowRulesProcessorModule } from './request-workflow/request-workflow-rules-processor/request-workflow-rules-processor.module';

@Module({
  imports: [
    ApprovalWorkflowModule,
    RequestWorfklowModule,
    RequestWorkflowRulesProcessorModule,
    RequestNotificationActionModule,
  ],
})
export class RequestManagementWorkspaceModule {}
