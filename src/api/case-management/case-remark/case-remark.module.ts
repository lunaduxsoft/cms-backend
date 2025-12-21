import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseRemarkController } from './case-remark.controller';
import { CaseRemarkService } from './case-remark.service';

@Module({
  imports: [TenantModule],
  controllers: [CaseRemarkController],
  providers: [CaseRemarkService],
})
export class CaseRemarkModule {}
