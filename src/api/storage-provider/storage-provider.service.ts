import {
  Injectable,
  Logger,
  Inject,
  InternalServerErrorException,
} from '@nestjs/common';
import { StorageProvider } from './interface/storage-provider.interface';
import { Readable } from 'stream';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Injectable()
export class StorageProviderService {
  private readonly logger = new Logger(StorageProviderService.name);

  constructor(
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
  ) {}

  async downloadDocument(key: string): Promise<Readable> {
    try {
      const fileStream = await this.storageProvider.downloadFile(key);
      return fileStream;
    } catch (error) {
      this.logger.error(
        `Failed to download document file with key: ${key}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to download document');
    }
  }

  async deleteDocument(key: string): Promise<CommonResponseDto> {
    try {
      await this.storageProvider.deleteFile(key);
      return {
        message: 'Document Deleted Successfully',
      };
    } catch (error) {
      this.logger.error(
        `Failed to download document file with key: ${key}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to download document');
    }
  }
}
