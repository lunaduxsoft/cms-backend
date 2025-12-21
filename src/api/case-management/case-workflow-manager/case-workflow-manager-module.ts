import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseWorkflowExecutionModule } from '../case-workflow-execution/case-workflow-execution.module';
import { CaseWorkflowInitiationService } from './services/case-workflow-initiation.service';
import { CaseWorkflowManagerService } from './services/case-workflow-manager.service';
import { WorkflowLoaderService } from './services/workflow-loader.service';
import { RuleEvaluatorModule } from 'src/api/rule-evaluator/rule-evaluator.module';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';

@Module({
  imports: [
    TenantModule,
    RuleEvaluatorModule,
    CaseAuditTrailModule,
    CaseWorkflowExecutionModule,
  ],
  providers: [
    CaseWorkflowManagerService,
    WorkflowLoaderService,
    CaseWorkflowInitiationService,
  ],
  exports: [CaseWorkflowManagerService, CaseWorkflowInitiationService],
})
export class CaseWorkflowManagerModule {}
