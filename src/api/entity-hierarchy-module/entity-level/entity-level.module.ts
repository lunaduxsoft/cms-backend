import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { EntityLevelService } from './entity-level.service';
import { EntityLevelController } from './entity-level.controller';

@Module({
  imports: [TenantModule],
  controllers: [EntityLevelController],
  providers: [EntityLevelService],
})
export class EntityLevelModule {}
