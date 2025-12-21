import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RequestStaticAnalyticsController } from './static-analytics.controller';
import { UserEntityMappingModule } from 'src/api/teams/user-entity-mapping/user-entity-mapping.module';
import { RequestStaticAnalyticsService } from './services/static-analytics.service';

@Module({
  imports: [TenantModule, UserEntityMappingModule],
  providers: [RequestStaticAnalyticsService],
  controllers: [RequestStaticAnalyticsController],
})
export class RequestStaticAnalyticsModule {}
