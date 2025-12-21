import { Module } from '@nestjs/common';
import { ForwardRequestStepHandler } from './services/step-handlers/forward-step-handler.service';
import { ApprovalWorkflowExecutionService } from './services/approval-workflow-execution.service';
import { RecallStepHandler } from './services/step-handlers/recall-step-handler.service';
import { SendBackRequestStepHandler } from './services/step-handlers/send-back-step-handler.service';
import { SubmitStepHandler } from './services/step-handlers/submit-step-handler.service';
import { ApprovalWorkflowLevelsSnapshotService } from './services/workflow-handlers/approval-workflow-levels-snapshot.service';
import { ApprovalWorkflowProgressLoaderService } from './services/workflow-handlers/approval-workflow-loader.service';
import { ApprovalWorkflowUtilityService } from './services/workflow-handlers/approval-workflow-utility.service';
import { RequestStepStatusService } from './services/workflow-handlers/request-step-status.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestAuditTrailModule } from '../request-audit-trail/request-audit-trail.module';
import { ApprovalWorkflowExecutionController } from './approval-workflow-execution.controller';
import { ApproveStepHandler } from './services/step-handlers/approve-step-handler.service';
import { SubmitRecalledStepHandler } from './services/step-handlers/submit-recalled-step-handler.service';
import { SendBackToSubmitterStepHandler } from './services/step-handlers/send-back-to-submitter-step-handler.service';

@Module({
  imports: [TenantModule, RequestAuditTrailModule],
  controllers: [ApprovalWorkflowExecutionController],
  providers: [
    ForwardRequestStepHandler,
    RecallStepHandler,
    SendBackRequestStepHandler,
    SubmitStepHandler,
    ApprovalWorkflowLevelsSnapshotService,
    ApprovalWorkflowProgressLoaderService,
    ApprovalWorkflowUtilityService,
    RequestStepStatusService,
    ApprovalWorkflowExecutionService,
    ApproveStepHandler,
    SubmitRecalledStepHandler,
    SendBackToSubmitterStepHandler,
  ],
})
export class ApprovalExecutionWorkflowModule {}
