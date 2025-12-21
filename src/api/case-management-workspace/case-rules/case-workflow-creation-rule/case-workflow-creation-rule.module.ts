import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseWorkFlowCreationRuleController } from './case-workflow-creation-rule.controller';
import { CaseWorkflowCreationRuleService } from './services/case-workflow-creation.service';
import { CaseWorkflowCreationWriteService } from './services/case-workflow-creation-write.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [CaseWorkFlowCreationRuleController],
  providers: [
    CaseWorkflowCreationRuleService,
    CaseWorkflowCreationWriteService,
  ],
})
export class CaseWorkFlowCreationRuleModule {}
