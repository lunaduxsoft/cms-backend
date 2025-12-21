import { Module } from '@nestjs/common';
import { GroupController } from './group.controller';
import { GroupService } from './group.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { GroupUploadProcessor } from './group-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { RbacModule } from 'src/api/rbac/rbac.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    BullModule.registerQueue({
      name: 'bulk-upload-impact',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [GroupController],
  providers: [GroupService, GroupUploadProcessor],
})
export class GroupModule {}
