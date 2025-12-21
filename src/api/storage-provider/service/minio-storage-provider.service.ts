import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Client } from 'minio';
import { getConfig } from 'src/infra/config/app.config';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { StorageProvider } from '../../storage-provider/interface/storage-provider.interface';
import { Readable } from 'stream';

@Injectable()
export class MinioStorageProvider implements StorageProvider {
  private readonly logger = new Logger(MinioStorageProvider.name);
  private minioClient: Client;
  private bucket: string;

  constructor() {
    this.minioClient = new Client({
      endPoint: getConfig().minioEndpoint,
      port: getConfig().minioPort,
      useSSL: getConfig().minioUseSSL,
      accessKey: getConfig().minioAccessKey,
      secretKey: getConfig().minioSecretKey,
    });
    this.bucket = getConfig().minioBucket;
  }

  async uploadFile(
    key: string,
    fileBuffer: Buffer,
    fileSize: number,
    mimetype: string,
  ) {
    const bucket = this.bucket;

    try {
      const bucketExists = await this.bucketExists(bucket);
      if (!bucketExists) {
        throw new BadRequestException(
          `Bucket "${this.bucket}" does not exist.`,
        );
      }

      await this.minioClient.putObject(bucket, key, fileBuffer, fileSize, {
        'Content-Type': mimetype,
      });
      return key;
    } catch (error) {
      logError(`Upload to MinIO failed`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to upload file');
    }
  }

  async downloadFile(key: string): Promise<Readable> {
    try {
      const bucketExists = await this.bucketExists(this.bucket);
      if (!bucketExists) {
        throw new BadRequestException(
          `Bucket "${this.bucket}" does not exist.`,
        );
      }
      const stream = await this.minioClient.getObject(this.bucket, key);
      return stream;
    } catch (error) {
      logError(
        `Download from MinIO failed for key: ${key}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to download file');
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      const bucketExists = await this.bucketExists(this.bucket);
      if (!bucketExists) {
        throw new BadRequestException(
          `Bucket "${this.bucket}" does not exist.`,
        );
      }

      await this.minioClient.removeObject(this.bucket, key);
    } catch (error) {
      logError(
        `Error deleting file from MinIO with key: ${key}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to delete file');
    }
  }

  async getPresignedUploadUrl(
    key: string,
  ): Promise<{ key: string; url: string }> {
    try {
      const bucketExists = await this.bucketExists(this.bucket);
      if (!bucketExists) {
        throw new BadRequestException(
          `Bucket "${this.bucket}" does not exist.`,
        );
      }
      const url = await this.minioClient.presignedPutObject(
        this.bucket,
        key,
        15 * 60,
      ); // valid for 15 mins

      return { key, url };
    } catch (error) {
      logError(`Failed to generate presigned upload URL`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Presigned upload URL generation failed',
          );
    }
  }

  async getPresignedDownloadUrl(key: string): Promise<string> {
    try {
      const bucketExists = await this.bucketExists(this.bucket);
      if (!bucketExists) {
        throw new BadRequestException(
          `Bucket "${this.bucket}" does not exist.`,
        );
      }

      let url = await this.minioClient.presignedGetObject(
        this.bucket,
        key,
        60 * 60,
      );

      return await this.minioClient.presignedGetObject(
        this.bucket,
        key,
        60 * 60,
      );

    } catch (error) {
      logError(`Failed to generate presigned download URL`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Presigned download URL generation failed',
          );
    }
  }

  private async bucketExists(bucketName: string): Promise<boolean> {
    try {
      return await this.minioClient.bucketExists(bucketName);
    } catch (error) {
      logError(`Error checking bucket "${bucketName}"`, this.logger, error);
      return false;
    }
  }
}
