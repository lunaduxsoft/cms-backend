import { Module } from '@nestjs/common';
import { FieldController } from './field.controller';
import { FieldService } from './services/field.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FieldDropdownOptionsUploadProcessor } from './services/field-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { FieldBulkUploadService } from './services/field-bulk-upload.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-field-options',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [FieldController],
  providers: [
    FieldService,
    FieldBulkUploadService,
    FieldDropdownOptionsUploadProcessor,
  ],
})
export class FieldModule {}
