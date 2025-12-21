import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseWorkflowExecutionService } from './services/case-workflow-execution.service';
import { CaseDataLoaderService } from './services/loader-service/case-data-loader.service';
import { CaseWorkflowExecutionController } from './case-workflow-execution.controller';
import { CaseWorkflowProgressLoaderService } from './services/loader-service/case-workflow-progress-loader.service';
import { CaseWorkflowUtilityService } from './services/workflow-handlers/case-workflow-utility.service';
import { CaseStepStatusService } from './services/case-step-status.service';
import { WorkflowGroupConditionEvaluator } from './services/workflow-handlers/case-group-level-condition-evaluator.service';
import { CaseWorkflowGroupLevelService } from './services/workflow-handlers/case-workflow-group-level.service';
import { CaseWorkflowUserLevelService } from './services/workflow-handlers/case-workflow-user-level.service';
import { AssignGroupStepHandler } from './services/step-handlers/assign-group-step-handler.service';
import { AssignUserStepHandler } from './services/step-handlers/assign-user-step-handler.service';
import { ForwardStepHandler } from './services/step-handlers/forward-step-handler.service';
import { PushToNextDepartmentStepHandler } from './services/step-handlers/push-next-department-step-handler.service';
import { SendBackStepHandler } from './services/step-handlers/send-back-step-handler.service';
import { AcceptCaseStepHandler } from './services/step-handlers/accept-case-step-handler.service';
import { CaseTatModule } from 'src/api/case-management/case-tat/case-tat.module';
import { CaseTatService } from 'src/api/case-management/case-tat/case-tat.service';
import { RuleEvaluatorModule } from 'src/api/rule-evaluator/rule-evaluator.module';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';
import { DirectUserAssignmentStepHandler } from './services/step-handlers/direct-user-assignment-handler.service';
import { ReassignStepHandler } from './services/step-handlers/reassign-step-handler.service';

@Module({
  imports: [
    TenantModule,
    RuleEvaluatorModule,
    CaseAuditTrailModule,
    CaseTatModule,
  ],

  providers: [
    CaseStepStatusService,
    AssignGroupStepHandler,
    AssignUserStepHandler,
    ForwardStepHandler,
    SendBackStepHandler,
    PushToNextDepartmentStepHandler,
    CaseWorkflowUserLevelService,
    CaseWorkflowGroupLevelService,
    CaseWorkflowExecutionService,
    WorkflowGroupConditionEvaluator,
    CaseDataLoaderService,
    CaseWorkflowProgressLoaderService,
    CaseWorkflowUtilityService,
    CaseTatService,
    AcceptCaseStepHandler,
    DirectUserAssignmentStepHandler,
    ReassignStepHandler,
  ],
  controllers: [CaseWorkflowExecutionController],
  exports: [CaseTatService],
})
export class CaseWorkflowExecutionModule {}
