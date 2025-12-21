import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseDocumentService } from './case-document.service';
import { CaseDocumentController } from './case-document.controller';
import { StorageProviderModule } from '../../storage-provider/storage-provider.module';
import { CaseAuditTrailModule } from '../case-audit-trail/case-audit-trail.module';
import { RbacModule } from '../../rbac/rbac.module';
import { CaseModule } from '../case/case.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    StorageProviderModule,
    CaseAuditTrailModule,
    CaseModule,
  ],
  controllers: [CaseDocumentController],
  providers: [CaseDocumentService],
})
export class CaseDocumentModule {}
