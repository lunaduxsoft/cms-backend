import { Module } from '@nestjs/common';
import { RoleController } from './role.controller';
import { RoleService } from './role.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RoleUploadProcessor } from './role-upload.processor';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { PermissionModule } from 'src/api/teams/permission/permission.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    PermissionModule,
    BullModule.registerQueue({
      name: 'bulk-upload-role',
    }),
    BulkUploadAuditLogModule,
  ],
  controllers: [RoleController],
  providers: [RoleService, RoleUploadProcessor],
})
export class RoleModule {}
