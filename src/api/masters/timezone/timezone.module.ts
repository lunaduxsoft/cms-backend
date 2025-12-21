import { Module } from '@nestjs/common';
import { TimezoneController } from './timezone.controller';
import { TimezoneService } from './timezone.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [TimezoneController],
  providers: [TimezoneService],
})
export class TimezoneModule {}
