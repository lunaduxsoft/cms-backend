import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseWorkflowTimeTriggerRuleService } from './case-workflow-time-trigger-rule.service';
import { CaseWorkflowTimeTriggerRuleController } from './case-workflow-time-trigger-rule.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [CaseWorkflowTimeTriggerRuleController],
  providers: [CaseWorkflowTimeTriggerRuleService],
})
export class CaseWorkFlowTimeTriggerRuleModule {}
