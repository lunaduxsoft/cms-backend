import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { EntityHierarchyService } from './entity-hierarchy.service';
import { EntityHierarchyController } from './entity-hierarchy.controller';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [TenantModule, RbacModule],
  providers: [EntityHierarchyService],
  controllers: [EntityHierarchyController],
})
export class EntityHierarchyModule {}
