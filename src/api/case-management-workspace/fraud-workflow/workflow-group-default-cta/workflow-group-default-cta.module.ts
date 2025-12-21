import { Module } from '@nestjs/common';
import { WorkflowGroupDefaultCtaService } from './workflow-group-default-cta.service';
import { WorkflowGroupDefaultCtaController } from './workflow-group-default-cta.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [WorkflowGroupDefaultCtaService],
  controllers: [WorkflowGroupDefaultCtaController],
})
export class WorkflowGroupDefaultCtaModule {}
