import { Module } from '@nestjs/common';
import { UserService } from './services/users.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { InviteUserModule } from 'src/api/auth-user-invite/invite-user.module';
import { UserUploadQueueService } from './user-upload.queue.service';
import { BulkUploadAuditLogModule } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.module';
import { BullModule } from '@nestjs/bullmq';
import { UserBulkUploadService } from './services/user-bulk-upload.service';
import { UserUtilsService } from './services/users-utils.service';
import { UserProfileController } from './controllers/user-profile.controller';
import { UserController } from './controllers/users.controller';
import { ConfigModule } from '@nestjs/config';
import { RbacModule } from 'src/api/rbac/rbac.module';
import { BulkUploadSummaryLogModule } from 'src/api/bulk-upload-audit/bulk-upload-summary-log/bulk-upload-summary-log.module';

@Module({
  imports: [
    TenantModule,
    RbacModule,
    InviteUserModule,
    BullModule.registerQueue({
      name: 'bulk-upload-user',
    }),
    BulkUploadAuditLogModule,
    BulkUploadSummaryLogModule,
    ConfigModule,
  ],
  controllers: [UserController, UserProfileController],
  providers: [
    UserService,
    UserUploadQueueService,
    UserBulkUploadService,
    UserUtilsService,
  ],
  exports: [UserUtilsService],
})
export class UserModule {}
