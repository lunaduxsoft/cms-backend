import { Module } from '@nestjs/common';
import { MasterListController } from './master-list.controller';
import { MasterListService } from './master-list.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  controllers: [MasterListController],
  providers: [MasterListService],
})
export class MasterListModule {}
