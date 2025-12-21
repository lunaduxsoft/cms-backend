import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource, EntityManager } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StorageProvider } from '../../../storage-provider/interface/storage-provider.interface';
import * as path from 'path';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { plainToInstance } from 'class-transformer';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import pMap from 'p-map';
import { RequestAuditTrailService } from '../../request-audit-trail/request-audit-trail.service';
import { UploadRequestDocumentDto } from '../dto/upload-request-document.dto';
import { RequestDocumentEntity } from '../entities/request-document.entity';
import { CreateGeneralRequestLogDto } from '../../request-audit-trail/dto/create-general-request-log.dto';
import { RequestDocumentListDto } from '../dto/request-document-list.dto';
import { RequestDocumentQueryParamsDto } from '../dto/request-document-params.dto';
import { RequestDocumentAuditTrailService } from '../../request-document-audit-trail/request-document-audit-trail.service';
import { CreateRequestDocumentLogDto } from '../../request-document-audit-trail/dto/create-request-document-log.dto';
import { RequestEntity } from '../../request/entities/request.entity';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';

@Injectable()
export class RequestDocumentService {
  private readonly logger = new Logger(RequestDocumentService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
    private readonly requestAuditTrailService: RequestAuditTrailService,
    private readonly requestDocumentAuditTrailService: RequestDocumentAuditTrailService,
  ) {}

  async uploadRequestDocuments(
    tenantConnection: DataSource,
    files: Express.Multer.File[],
    requestDocument: UploadRequestDocumentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await this.uploadDocuments(
        queryRunner.manager,
        files,
        requestDocument,
        user,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Request Document uploaded',
      };
    } catch (error) {
      logError('Error uploading Request Document : ', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to upload Request Document',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async uploadDocuments(
    querRunnerManager: EntityManager,
    files: Express.Multer.File[],
    requestDocument: UploadRequestDocumentDto,
    user: MinimalUserDto,
  ) {
    const uploadedDocs = [];
    const uploadedKeys: string[] = [];
    try {
      const requestRepository = querRunnerManager.getRepository(RequestEntity);

      const requestDetail = await requestRepository.findOne({
        where: { id: requestDocument.request_id },
        select: ['status'],
      });

      await pMap(
        files,
        async (file) => {
          const docResult = await querRunnerManager.insert(
            RequestDocumentEntity,
            {
              request_id: requestDocument.request_id,
              request_document_type: requestDocument.request_document_type,
              filename: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              uploaded: { id: user.id },
            },
          );

          const docId = docResult.identifiers[0].id;
          const folderPath = `requests/${requestDocument.request_id}/request-documents`;
          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${docId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await querRunnerManager.update(RequestDocumentEntity, docId, {
            key,
          });

          uploadedKeys.push(key);
          uploadedDocs.push({
            id: docId,
            filename: file.originalname,
            key,
          });

          if (requestDetail.status !== RequestStatus.UNSUBMITTED) {
            const requestDocumentLog: CreateRequestDocumentLogDto = {
              request_id: requestDocument.request_id,
              performed_by_user: [
                user.first_name,
                user.middle_name,
                user.last_name,
              ]
                .filter(Boolean)
                .join(' '),
              request_document_type: requestDocument.request_document_type,
              action_type: ActionType.DOCUMENT_UPLOADED,
              filename: file.originalname,
              key,
              mimetype: file.mimetype,
            };

            await this.requestDocumentAuditTrailService.createRequestDocumentLog(
              querRunnerManager,
              requestDocumentLog,
            );
          }
        },
        { concurrency: 5 }, // Limit parallelism to 5 files at a time
      );

      const requestLog: CreateGeneralRequestLogDto = {
        request_id: requestDocument.request_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_UPLOADED,
      };

      await this.requestAuditTrailService.createGeneralRequestLog(
        querRunnerManager,
        requestLog,
      );
    } catch (error) {
      // Clean up orphaned uploads
      logError('Error uploading Documents : ', this.logger, error);
      for (const key of uploadedKeys) {
        try {
          await this.storageProvider.deleteFile(key); // optional cleanup method
        } catch (cleanupError) {
          console.error(`Failed to clean up file: ${key}`, cleanupError);
        }
      }
      throw new InternalServerErrorException('Failed to upload Documents');
    }
  }

  async deleteRequestDocument(
    tenantConnection: DataSource,
    requestDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const requestDocumentRepository = queryRunner.manager.getRepository(
        RequestDocumentEntity,
      );

      const requestDocument = await requestDocumentRepository
        .createQueryBuilder('requestDocument')
        .select([
          'requestDocument.id',
          'requestDocument.request_id',
          'requestDocument.key',
        ])
        .where('requestDocument.id = :id', { id: requestDocumentId })
        .getOne();

      await this.storageProvider.deleteFile(requestDocument.key);

      await queryRunner.manager.delete(RequestDocumentEntity, {
        id: requestDocumentId,
      });

      const requestLog: CreateGeneralRequestLogDto = {
        request_id: requestDocument.request_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_DELETED,
      };

      await this.requestAuditTrailService.createGeneralRequestLog(
        queryRunner.manager,
        requestLog,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'File deleted sucessfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error deleting file : ', this.logger, error);
      throw new InternalServerErrorException('Failed to delete file');
    } finally {
      await queryRunner.release();
    }
  }

  async getRequestDocuments(
    tenantConnection: DataSource,
    requestParams: RequestDocumentQueryParamsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestDocumentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestDocumentEntity,
      );

      const requestDocuments = await requestDocumentRepository
        .createQueryBuilder('requestDocument')
        .leftJoinAndSelect('requestDocument.uploaded', 'uploaded')
        .select([
          'requestDocument.id',
          'requestDocument.request_id',
          'requestDocument.filename',
          'requestDocument.key',
          'requestDocument.mimetype',
          'requestDocument.request_document_type',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ])
        .where('requestDocument.request_id = :requestId', {
          requestId: requestParams.requestId,
        })
        .andWhere(
          'requestDocument.request_document_type = :requestDocumentType',
          {
            requestDocumentType: requestParams.requestDocumentType,
          },
        )
        .getMany();

      const documentsWithUrls = await Promise.all(
        requestDocuments.map(async (doc) => {
          const downloadUrl =
            await this.storageProvider.getPresignedDownloadUrl(doc.key);
          return { ...doc, downloadUrl };
        }),
      );

      return {
        data: plainToInstance(RequestDocumentListDto, documentsWithUrls, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching request documents', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive request documents',
      );
    }
  }
}
