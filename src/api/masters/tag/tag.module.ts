import { Module } from '@nestjs/common';
import { TagController } from './tag.controller';
import { TagService } from './tag.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { TagUploadProcessor } from './tag-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-tag',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [TagController],
  providers: [TagService, TagUploadProcessor],
})
export class TagModule {}
