import { Module } from '@nestjs/common';
import { MinioStorageProvider } from './service/minio-storage-provider.service';
import { S3StorageProvider } from './service/s3-storage-provider.service';
import { StorageProviderFactory } from './storage-provider-factory.service';
import { StorageProviderController } from './storage-provider.controller';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { StorageProviderService } from './storage-provider.service';

@Module({
  imports: [TenantModule],
  controllers: [StorageProviderController],
  providers: [
    StorageProviderService,
    MinioStorageProvider,
    S3StorageProvider,
    StorageProviderFactory,
    {
      provide: 'STORAGE_PROVIDER',
      useFactory: async (factory: StorageProviderFactory) => {
        return factory.getProvider();
      },
      inject: [StorageProviderFactory],
    },
  ],
  exports: ['STORAGE_PROVIDER'],
})
export class StorageProviderModule {}
