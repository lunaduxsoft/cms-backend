import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { StaticUserAnalyticsService } from './static-user-analytics.service';
import { StaticAnalyticsController } from './static-analytics.controller';
import { StaticEntityAnalyticsService } from './static-entity-analytics.service';
import { UserEntityMappingModule } from 'src/api/teams/user-entity-mapping/user-entity-mapping.module';

@Module({
  imports: [TenantModule, UserEntityMappingModule],
  providers: [StaticUserAnalyticsService, StaticEntityAnalyticsService],
  controllers: [StaticAnalyticsController],
})
export class StaticAnalyticsModule {}
