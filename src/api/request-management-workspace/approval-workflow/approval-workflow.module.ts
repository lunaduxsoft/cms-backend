import { Module } from '@nestjs/common';
import { ApprovalWorkFlowController } from './approval-workflow.controller';
import { ApprovalWorkflowService } from './services/approval-workflow.service';
import { ApprovalWorkflowWriteService } from './services/approval-workflow-write.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [ApprovalWorkFlowController],
  providers: [ApprovalWorkflowService, ApprovalWorkflowWriteService],
})
export class ApprovalWorkflowModule {}
