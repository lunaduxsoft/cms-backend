import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { InvestigationConfigurationService } from './investigation-configuration.service';
import { InvestigationConfigurationController } from './investigation-configuration.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [InvestigationConfigurationController],
  providers: [InvestigationConfigurationService],
})
export class InvestigationConfigurationModule {}
