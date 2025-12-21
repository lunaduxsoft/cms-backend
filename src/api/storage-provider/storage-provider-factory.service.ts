import { BadRequestException, Injectable } from '@nestjs/common';
import { StorageProvider } from './interface/storage-provider.interface';
import { ModuleRef } from '@nestjs/core';
import { MinioStorageProvider } from './service/minio-storage-provider.service';
import { S3StorageProvider } from './service/s3-storage-provider.service';
import { ConfigService } from '@nestjs/config';
import { AppConfig } from 'src/infra/config/app-config.type';

@Injectable()
export class StorageProviderFactory {
  private instance: StorageProvider;

  constructor(
    private readonly configService: ConfigService,
    private readonly moduleRef: ModuleRef, // for lazy DI
  ) {}

  async getProvider(): Promise<StorageProvider> {
    if (this.instance) return this.instance;

    const providerName = this.configService.get<string>('app.storageProvider');
    if (providerName === 'minio') {
      this.instance = await this.moduleRef.create(MinioStorageProvider);
    } else if (providerName === 's3') {
      this.instance = await this.moduleRef.create(S3StorageProvider);
    } else {
      throw new BadRequestException('Invalid STORAGE_PROVIDER in env');
    }

    return this.instance;
  }
}
