import { Module } from '@nestjs/common';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { EmailLogController } from './email-log.controller';
import { EmailLogService } from './email-log.service';

@Module({
  imports: [TenantModule],
  controllers: [EmailLogController],
  providers: [EmailLogService],
  exports: [EmailLogService],
})
export class EmailLogModule {}
