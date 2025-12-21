import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseCreationUtilsService } from './case-creation-utils.service';

@Module({
  imports: [TenantModule],
  providers: [CaseCreationUtilsService],
  exports: [CaseCreationUtilsService],
})
export class CaseCreationUtilsModule {}
