import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseWorkFlowUpdateRuleController } from './case-workflow-update-rule.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { CaseWorkflowUpdateWriteService } from './services/case-workflow-update-rule-write.service';
import { CaseWorkflowUpdateRuleService } from './services/case-workflow-update-rule.service';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [CaseWorkFlowUpdateRuleController],
  providers: [CaseWorkflowUpdateRuleService, CaseWorkflowUpdateWriteService],
})
export class CaseWorkFlowUpdateRuleModule {}
