import { Module } from '@nestjs/common';
import { TenantModule } from '../multi-tenancy/tenant.module';
import { StorageProviderModule } from '../storage-provider/storage-provider.module';
import { TrainingDocumentService } from './services/training-document.service';
import { TrainingModuleService } from './services/training-module.service';
import { TrainingController } from './training-module.controller';

@Module({
  imports: [TenantModule, StorageProviderModule],
  providers: [TrainingModuleService, TrainingDocumentService],
  controllers: [TrainingController],
})
export class TrainingModule {}
