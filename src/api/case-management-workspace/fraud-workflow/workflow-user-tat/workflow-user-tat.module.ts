import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkflowUserLevelTatController } from './workflow-user-tat.controller';
import { WorkflowUserLevelTatService } from './workflow-user-tat.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [WorkflowUserLevelTatController],
  providers: [WorkflowUserLevelTatService],
})
export class WorkflowUserLevelTatModule {}
