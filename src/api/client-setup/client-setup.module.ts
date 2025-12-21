import { Module } from '@nestjs/common';
import { ClientSetupController } from './client-setup.controller';
import { ClientSetupService } from './client-setup.service';
import { TenantSetupPipeline } from './tenant-setup.pipeline';
import { SchemaService } from './schema.service';
import { ClientManagementService } from './client-management.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { InviteUserModule } from '../auth-user-invite/invite-user.module';

@Module({
  imports: [TenantModule, InviteUserModule],
  controllers: [ClientSetupController],
  providers: [
    ClientSetupService,
    SchemaService,
    TenantSetupPipeline,
    ClientManagementService,
  ],
})
export class ClientSetupModule {}
