import { Module } from '@nestjs/common';
import { ImpactController } from './impact.controller';
import { ImpactService } from './impact.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { ImpactUploadProcessor } from './impact-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';

@Module({
  imports: [
    TenantModule,
    BullModule.registerQueue({
      name: 'bulk-upload-impact',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [ImpactController],
  providers: [ImpactService, ImpactUploadProcessor],
})
export class ImpactModule {}
