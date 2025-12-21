import { Module } from '@nestjs/common';
import { IncidentCategorizationController } from './incident-categorization.controller';
import { IncidentCategorizationService } from './incident-categorization.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { FraudNatureUploadProcessor } from './incident-categorization-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { RbacModule } from 'src/api/rbac/rbac.module';
@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-fraud-nature',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [IncidentCategorizationController],
  providers: [IncidentCategorizationService, FraudNatureUploadProcessor],
})
export class IncidentCategorizationModule {}
