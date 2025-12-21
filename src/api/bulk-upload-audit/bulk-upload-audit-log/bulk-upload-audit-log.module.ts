import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { BulkUploadAuditLogService } from './bulk-upload-audit-log.service';

@Module({
  imports: [TenantModule],
  providers: [BulkUploadAuditLogService],
  exports: [BulkUploadAuditLogService],
})
export class BulkUploadAuditLogModule {}
