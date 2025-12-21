import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseSubStatusController } from './case-sub-status.controller';
import { CaseSubStatusService } from './case-sub-status.service';

@Module({
  imports: [TenantModule],
  controllers: [CaseSubStatusController],
  providers: [CaseSubStatusService],
})
export class CaseSubStatusModule {}
