import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestDocumentAuditTrailController } from './request-document-audit-trail.controller';
import { RequestDocumentAuditTrailService } from './request-document-audit-trail.service';
import { StorageProviderModule } from 'src/api/storage-provider/storage-provider.module';

@Module({
  imports: [TenantModule, StorageProviderModule],
  providers: [RequestDocumentAuditTrailService],
  controllers: [RequestDocumentAuditTrailController],
  exports: [RequestDocumentAuditTrailService],
})
export class RequestDocumentAuditTrailModule {}
