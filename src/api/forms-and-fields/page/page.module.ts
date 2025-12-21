import { Module } from '@nestjs/common';
import { PageService } from './page.service';
import { PageController } from './page.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  controllers: [PageController],
  providers: [PageService],
})
export class PageModule {}
