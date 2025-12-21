import { Module } from '@nestjs/common';
import { FormTypeService } from './services/form-type.service';
import { FormTypeController } from './form-type.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormTypeUploadProcessor } from './services/form-type-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { FormTypeBulkUploadService } from './services/form-type-upload.service';
import { FormTypeUtilsService } from './services/form-type-utils.service';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-form-type',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [FormTypeController],
  providers: [
    FormTypeService,
    FormTypeUtilsService,
    FormTypeBulkUploadService,
    FormTypeUploadProcessor,
  ],
})
export class FormTypeModule {}
