import { Module } from '@nestjs/common';
import { BulkUploadSummaryLogService } from './bulk-upload-summary-log.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { BulkUploadSummaryLogController } from './bulk-upload-sumary-log.controller';

@Module({
  imports: [TenantModule],
  providers: [BulkUploadSummaryLogService],
  controllers: [BulkUploadSummaryLogController],
  exports: [BulkUploadSummaryLogService],
})
export class BulkUploadSummaryLogModule {}
