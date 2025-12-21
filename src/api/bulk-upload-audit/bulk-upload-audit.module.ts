import { Module } from '@nestjs/common';
import { BulkUploadAuditLogModule } from './bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BulkUploadSummaryLogModule } from './bulk-upload-summary-log/bulk-upload-summary-log.module';

@Module({
  imports: [BulkUploadAuditLogModule, BulkUploadSummaryLogModule],
})
export class BulkUploadAuditModule {}
