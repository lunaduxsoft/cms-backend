import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { StorageProviderModule } from '../../storage-provider/storage-provider.module';
import { RbacModule } from '../../rbac/rbac.module';
import { RequestAuditTrailModule } from '../request-audit-trail/request-audit-trail.module';
import { RequestDocumentController } from './request-document.controller';
import { RequestDocumentService } from './services/request-document.service';
import { RequestDocumentAuditTrailModule } from '../request-document-audit-trail/request-document-audit-trail.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    StorageProviderModule,
    RequestAuditTrailModule,
    RequestDocumentAuditTrailModule,
  ],
  controllers: [RequestDocumentController],
  providers: [RequestDocumentService],
  exports: [RequestDocumentService],
})
export class RequestDocumentModule {}
