import { Module } from '@nestjs/common';
import { FormFieldController } from './form-field.controller';
import { FormFieldService } from './form-field.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FormFieldPermissionModule } from '../form-field-permission/form-field-permission.module';
import { BullModule } from '@nestjs/bullmq';
import { FormFieldUploadProcessor } from './form-field-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { FormFieldWriteService } from './services/form-field-write.service';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    FormFieldPermissionModule,
    BullModule.registerQueue({
      name: 'formfield-bulk-upload-queue',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [FormFieldController],
  providers: [
    FormFieldService,
    FormFieldWriteService,
    FormFieldUploadProcessor,
  ],
})
export class FormFieldModule {}
