import { Module } from '@nestjs/common';
import { OrganizationProfileController } from './organization-profile.controller';
import { OrganizationProfileService } from './organization-profile.service';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { StorageProviderModule } from '../storage-provider/storage-provider.module';

@Module({
  imports: [TenantModule, StorageProviderModule],
  controllers: [OrganizationProfileController],
  providers: [OrganizationProfileService],
})
export class OrganizationProfileModule {}
