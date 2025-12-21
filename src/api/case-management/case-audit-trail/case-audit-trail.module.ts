import { Module } from '@nestjs/common';
import { CaseAuditTrailService } from './case-audit-trail.service';
import { CaseAuditTrailController } from './case-audit-trail.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  providers: [CaseAuditTrailService],
  controllers: [CaseAuditTrailController],
  exports: [CaseAuditTrailService],
})
export class CaseAuditTrailModule {}
