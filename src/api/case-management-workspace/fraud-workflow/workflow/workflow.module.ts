import { Module } from '@nestjs/common';
import { WorkflowService } from './workflow.service';
import { WorkFlowController } from './workflow.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [WorkFlowController],
  providers: [WorkflowService],
})
export class WorkflowModule {}
