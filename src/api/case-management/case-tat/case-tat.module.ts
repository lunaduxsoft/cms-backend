import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { CaseTatService } from './case-tat.service';
import { CaseTatController } from './case-tat.controller';

@Module({
  imports: [TenantModule],
  controllers: [CaseTatController],
  providers: [CaseTatService],
  exports: [CaseTatService],
})
export class CaseTatModule {}
