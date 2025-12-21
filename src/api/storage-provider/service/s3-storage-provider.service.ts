import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { getConfig } from 'src/infra/config/app.config';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { StorageProvider } from '../../storage-provider/interface/storage-provider.interface';
import {
  GetObjectCommand,
  PutObjectCommand,
  PutObjectCommandInput,
  S3Client,
  DeleteObjectCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { Readable } from 'stream';

@Injectable()
export class S3StorageProvider implements StorageProvider {
  private readonly logger = new Logger(S3StorageProvider.name);
  private readonly s3Client: S3Client;
  private readonly bucket: string;

  constructor() {
    this.s3Client = new S3Client({
      region: getConfig().s3Region,
      credentials: {
        accessKeyId: getConfig().s3AccessKey,
        secretAccessKey: getConfig().s3SecretKey,
      },
      endpoint: getConfig().s3Endpoint,
      forcePathStyle: true,
    });
    this.bucket = getConfig().s3Bucket;
  }

  async uploadFile(
    key: string,
    fileBuffer: Buffer,
    fileSize: number,
    mimetype: string,
  ) {
    try {
      const uploadParams: PutObjectCommandInput = {
        Bucket: this.bucket,
        Key: key,
        Body: fileBuffer,
        ContentType: mimetype,
        ContentLength: fileSize,
      };

      await this.s3Client.send(new PutObjectCommand(uploadParams));
      return key;
    } catch (error) {
      logError(`Upload to S3 failed`, this.logger, error);
      throw new InternalServerErrorException('Failed to upload to s3');
    }
  }

  async getPresignedUploadUrl(
    key: string,
    mimetype: string = 'application/octet-stream',
  ): Promise<{ key: string; url: string }> {
    try {
      const command = new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        ContentType: mimetype,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: 15 * 60, // 15 minutes
      });
      return { key, url };
    } catch (error) {
      logError(`Error generating presigned upload URL`, this.logger, error);
      throw new InternalServerErrorException(
        'Presigned upload URL generation failed',
      );
    }
  }

  async getPresignedDownloadUrl(key: string): Promise<string> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      const url = await getSignedUrl(this.s3Client, command, {
        expiresIn: 15 * 60, // 15 minutes
      });
      return url;
    } catch (error) {
      logError(`Error generating presigned download URL`, this.logger, error);
      throw new InternalServerErrorException(
        'Presigned download URL generation failed',
      );
    }
  }

  async downloadFile(key: string): Promise<Readable> {
    try {
      const command = new GetObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      const response = await this.s3Client.send(command);
      return response.Body as Readable;
    } catch (error) {
      logError(`Error downloading file from S3`, this.logger, error);
      throw new InternalServerErrorException('Failed to download file from S3');
    }
  }

  async deleteFile(key: string): Promise<void> {
    try {
      const command = new DeleteObjectCommand({
        Bucket: this.bucket,
        Key: key,
      });

      await this.s3Client.send(command);
    } catch (error) {
      logError(`Error deleting file from S3`, this.logger, error);
      throw new InternalServerErrorException('Failed to delete file from S3');
    }
  }
}
