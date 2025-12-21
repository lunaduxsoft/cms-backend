import { Module } from '@nestjs/common';
import { CaseStatusController } from './case-status.controller';
import { CaseStatusService } from './case-status.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseStatusUploadProcessor } from './case-status-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-case-status',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [CaseStatusController],
  providers: [CaseStatusService, CaseStatusUploadProcessor],
})
export class CaseStatusModule {}
