import { Module } from '@nestjs/common';
import { WorkflowGroupLevelService } from './services/workflow-group-level.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkFlowGroupLevelController } from './workflow-group-level.controller';
import { WorkflowGroupLevelConfigService } from './services/workflow-group-config.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [WorkflowGroupLevelService, WorkflowGroupLevelConfigService],
  controllers: [WorkFlowGroupLevelController],
  exports: [WorkflowGroupLevelService],
})
export class WorkflowGroupLevelModule {}
