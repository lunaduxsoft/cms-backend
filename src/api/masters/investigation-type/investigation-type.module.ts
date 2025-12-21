import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { InvestigationTypeController } from './investigation-type.controller';
import { InvestigationTypeService } from './investigation-type.service';
import { InvestigationTypeUploadProcessor } from './investigation-type-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-investigation-type',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [InvestigationTypeController],
  providers: [InvestigationTypeService, InvestigationTypeUploadProcessor],
})
export class InvestigationTypeModule {}
