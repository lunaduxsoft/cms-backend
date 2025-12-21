import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { InvestigationStageController } from './investigation-stage.controller';
import { InvestigationStageService } from './investigation-stage.service';
import { InvestigationStageUploadProcessor } from './investigation-stage-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-investigation-stage',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [InvestigationStageController],
  providers: [InvestigationStageService, InvestigationStageUploadProcessor],
})
export class InvestigationStageModule {}
