import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestAuditTrailService } from './request-audit-trail.service';
import { RequestAuditTrailController } from './request-audit-trail.controller';

@Module({
  imports: [TenantModule],
  providers: [RequestAuditTrailService],
  controllers: [RequestAuditTrailController],
  exports: [RequestAuditTrailService],
})
export class RequestAuditTrailModule {}
