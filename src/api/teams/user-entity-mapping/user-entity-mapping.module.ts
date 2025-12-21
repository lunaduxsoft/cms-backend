import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { UserEntityMappingService } from './user-entity-mapping.service';
import { UserEntityMappingController } from './user-entity-mapping.controller';

@Module({
  imports: [TenantModule],
  providers: [UserEntityMappingService],
  controllers: [UserEntityMappingController],
  exports: [UserEntityMappingService],
})
export class UserEntityMappingModule {}
