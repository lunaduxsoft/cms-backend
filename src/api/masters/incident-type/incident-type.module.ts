import { Module } from '@nestjs/common';
import { IncidentTypeController } from './incident-type.controller';
import { IncidentTypeService } from './incident-type.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { IncidentTypeUploadProcessor } from './incident-type-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-incident-type',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [IncidentTypeController],
  providers: [IncidentTypeService, IncidentTypeUploadProcessor],
})
export class IncidentTypeModule {}
