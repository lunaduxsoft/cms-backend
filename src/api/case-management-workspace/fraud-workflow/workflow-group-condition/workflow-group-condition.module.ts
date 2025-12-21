import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkflowGroupConditionService } from './workflow-group-condition.service';
import { WorkflowGroupConditionController } from './workflow-group-condition.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [WorkflowGroupConditionService],
  controllers: [WorkflowGroupConditionController],
})
export class WorkflowGroupConditionModule {}
