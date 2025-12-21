import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseDownloadService } from './services/case-download.service';
import { CaseDownloadController } from './case-download.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { CaseDownloadExportService } from './services/case-download-export.service';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [CaseDownloadController],
  providers: [CaseDownloadService, CaseDownloadExportService],
})
export class CaseDownloadModule {}
