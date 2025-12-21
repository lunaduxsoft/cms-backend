import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkflowUserLevelController } from './workflow-user-level.controller';
import { WorkflowUserLevelService } from './services/workflow-user-level.service';
import { WorkflowUserLevelUtil } from './services/workflow-user-level-util.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [WorkflowUserLevelController],
  providers: [WorkflowUserLevelService, WorkflowUserLevelUtil],
})
export class WorkflowUserLevelModule {}
