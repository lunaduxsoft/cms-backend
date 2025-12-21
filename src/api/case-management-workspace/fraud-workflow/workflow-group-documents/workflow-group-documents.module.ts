import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { WorkflowGroupDocumentService } from './workflow-group-documents.service';
import { WorkflowGroupDocumentController } from './workflow-group-documents.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [WorkflowGroupDocumentService],
  controllers: [WorkflowGroupDocumentController],
})
export class WorkflowGroupDocumentModule {}
