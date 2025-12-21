import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { HolidayListController } from './holiday-list.controller';
import { HolidayListService } from './holiday-list.service';
@Module({
  imports: [TenantModule],
  controllers: [HolidayListController],
  providers: [HolidayListService],
})
export class HolidayListModule {}
