import { Module } from '@nestjs/common';
import { EntityLevelModule } from './entity-level/entity-level.module';
import { EntityHierarchyModule } from './entity-hierarchy/entity-hierarchy.module';

@Module({
  imports: [EntityLevelModule, EntityHierarchyModule],
})
export class EntityHierarchyCoreModule {}
