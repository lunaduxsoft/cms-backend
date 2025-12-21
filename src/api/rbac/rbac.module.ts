import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacService } from './rbac.service';
import { RbacGuard } from './guards/rbac.guard';
import { RbacController } from './rbac.controller';

@Module({
  imports: [TenantModule],
  controllers: [RbacController],
  providers: [RbacService, RbacGuard],
  exports: [RbacGuard, RbacService],
})
export class RbacModule {}
