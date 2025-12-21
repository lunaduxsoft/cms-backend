import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ActionTypeController } from './action-type.controller';
import { ActionTypeService } from './action-type.service';
import { ActionTypeUploadProcessor } from './action-type-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-action-type',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [ActionTypeController],
  providers: [ActionTypeService, ActionTypeUploadProcessor],
})
export class ActionTypeModule {}
