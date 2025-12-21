import { Readable } from 'stream';

export interface StorageProvider {
  uploadFile(
    key: string,
    fileBuffer: Buffer,
    fileSize: number,
    mimetype: string,
  ): Promise<string>;

  downloadFile(key: string): Promise<Readable>;

  deleteFile(key: string): Promise<void>;

  getPresignedUploadUrl(key: string): Promise<{ key: string; url: string }>;

  getPresignedDownloadUrl(key: string): Promise<string>;
}
