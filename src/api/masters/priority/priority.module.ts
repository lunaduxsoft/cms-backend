import { Module } from '@nestjs/common';
import { PriorityController } from './priority.controller';
import { PriorityService } from './priority.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { PriorityUploadProcessor } from './priority-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-priority',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [PriorityController],
  providers: [PriorityService, PriorityUploadProcessor],
})
export class PriorityModule {}
