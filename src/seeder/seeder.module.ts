import { Module } from '@nestjs/common';
import { SeederService } from './seeder.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';

@Module({
  imports: [TenantModule],
  providers: [SeederService],
  exports: [SeederService],
})
export class SeederModule {}
