import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RuleEvaluatorModule } from 'src/api/rule-evaluator/rule-evaluator.module';
import { ApprovalWorkflowResolverService } from './services/approval-workflow-resolver.service';
import { ApprovalWorkflowLoaderService } from './services/approval-workflow-loader.service';
import { ApprovalWorkflowManagerService } from './services/approval-workflow-manager.service';

@Module({
  imports: [TenantModule, RuleEvaluatorModule],
  providers: [
    ApprovalWorkflowResolverService,
    ApprovalWorkflowManagerService,
    ApprovalWorkflowLoaderService,
  ],
  exports: [ApprovalWorkflowResolverService, ApprovalWorkflowManagerService],
})
export class ApprovalWorkflowManagerModule {}
