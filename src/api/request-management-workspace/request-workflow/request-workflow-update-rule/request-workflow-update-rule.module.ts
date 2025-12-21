import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestWorkflowUpdateRuleController } from './request-workflow-update-rule.controller';
import { RequestWorkflowUpdateRuleService } from './services/request-workflow-update-rule.service';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { RequestWorkflowUpdateWriteService } from './services/request-workflow-update-rule-write.service';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [RequestWorkflowUpdateRuleController],
  providers: [
    RequestWorkflowUpdateRuleService,
    RequestWorkflowUpdateWriteService,
  ],
})
export class RequestWorkflowUpdateRuleModule {}
