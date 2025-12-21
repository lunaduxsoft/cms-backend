import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { WorkflowUserUpdateCaseConfigService } from './services/workflow-user-update-case-config.service';
import { WorkflowUserUpdateCaseConfigController } from './workflow-user-update-case-config.controller';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [WorkflowUserUpdateCaseConfigService],
  controllers: [WorkflowUserUpdateCaseConfigController],
})
export class WorkflowUserUpdateCaseConfigModule {}
