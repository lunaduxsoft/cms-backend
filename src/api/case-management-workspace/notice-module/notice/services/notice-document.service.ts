import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import path from 'path';
import { CreateGeneralCaseLogDto } from 'src/api/case-management/case-audit-trail/dto/create-general-case-log.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource, EntityManager } from 'typeorm';
import { GetNoticeDocumentParamDto } from '../dto/documents/get-case-document-param.dto';
import { NoticeDocumentListDto } from '../dto/documents/notice-document-list.dto';
import { UploadNoticeDocumentDto } from '../dto/documents/upload-notice-document.dto';
import { NoticeDocumentEntity } from '../entities/notice-document.entity';
import { Uuid } from 'src/common/types/common.type';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { StorageProvider } from 'src/api/storage-provider/interface/storage-provider.interface';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class NoticeDocumentService {
  private readonly logger = new Logger(NoticeDocumentService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
  ) {}

  async uploadNoticeDocuments(
    tenantConnection: DataSource,
    files: Express.Multer.File[],
    noticeDoc: UploadNoticeDocumentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const { uploadedDocs } = await this.uploadNoticeDocumentHelper(
        queryRunner.manager,
        files,
        noticeDoc.noticeMappingId,
        user,
        noticeDoc.caseId ?? null,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Notice Document uploaded sucessfully',
        data: uploadedDocs,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error uploading Notice Document : ', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to upload Notice Document',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async uploadNoticeDocumentHelper(
    queryRunnerManager: EntityManager,
    files: Express.Multer.File[],
    noticeMappingId: Uuid,
    user: MinimalUserDto,
    caseId?: Uuid,
  ): Promise<{ uploadedDocs: any[] }> {
    const uploadedDocs = [];
    const uploadedKeys: string[] = [];
    try {
      const results = await Promise.all(
        files.map(async (file) => {
          const docResult = await queryRunnerManager.insert(
            NoticeDocumentEntity,
            {
              case_id: caseId ?? null,
              notice_mapping_id: noticeMappingId,
              filename: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              uploaded: { id: user.id },
            },
          );

          const docId = docResult.identifiers[0].id;
          const folderPath = caseId
            ? `cases/${caseId}/case-notice-documents`
            : `cases/case-notice-documents`;

          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${docId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await queryRunnerManager.update(NoticeDocumentEntity, docId, {
            key,
          });

          uploadedKeys.push(key);
          uploadedDocs.push({
            id: docId,
            filename: file.originalname,
            key,
          });
        }),
      );

      if (caseId) {
        const activeCaseStepLog: CreateGeneralCaseLogDto = {
          case_id: caseId,
          performed_by_user_id: user.id,
          action_category: ActionCategory.DOCUMENT,
          action_type: ActionType.DOCUMENT_UPLOADED,
        };
        await this.caseAuditTrailService.createGeneralCaseLog(
          queryRunnerManager,
          activeCaseStepLog,
        );
      }

      return { uploadedDocs: results };
    } catch (error) {
      logError(`Failed to upload Notice Document`, this.logger, error);
      try {
        await this.cleanupUploadedFiles(uploadedKeys);
      } catch (cleanupError) {
        logError('Cleanup failed after rollback', this.logger, cleanupError);
      }
      throw new InternalServerErrorException(
        'Failed to upload Notice Document',
      );
    }
  }

  private async cleanupUploadedFiles(keys: string[]): Promise<void> {
    if (!keys || keys.length === 0) return;

    await Promise.allSettled(
      keys.map(async (key) => {
        try {
          await this.storageProvider.deleteFile(key);
        } catch (cleanupError) {
          this.logger.warn(
            `Failed to delete orphaned file: ${key}`,
            cleanupError,
          );
        }
      }),
    );
  }

  async getNoticeDocuments(
    tenantConnection: DataSource,
    queryParam: GetNoticeDocumentParamDto,
  ): Promise<CommonResponseDto> {
    try {
      const noticeDocumentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        NoticeDocumentEntity,
      );

      const query = await noticeDocumentRepository
        .createQueryBuilder('noticeDocument')
        .leftJoinAndSelect('noticeDocument.uploaded', 'uploaded')
        .select([
          'noticeDocument.id',
          'noticeDocument.notice_mapping_id',
          'noticeDocument.case_id',
          'noticeDocument.filename',
          'noticeDocument.key',
          'noticeDocument.mimetype',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ])
        .where('noticeDocument.notice_mapping_id = :noticeMappingId', {
          noticeMappingId: queryParam.noticeMappingId,
        });

      if (queryParam.caseId) {
        query.andWhere('noticeDocument.case_id = :caseId', {
          caseGroupLevelId: queryParam.caseId,
        });
      }

      const noticeDocuments = await query.getMany();

      return {
        data: plainToInstance(NoticeDocumentListDto, noticeDocuments, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching notice documents', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive notice documents',
      );
    }
  }

  async deleteNoticeDocument(
    tenantConnection: DataSource,
    noticeDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const noticeDocumentRepository =
        queryRunner.manager.getRepository(NoticeDocumentEntity);

      const noticeDocument = await noticeDocumentRepository
        .createQueryBuilder('noticeDocument')
        .select([
          'noticeDocument.id',
          'noticeDocument.case_id',
          'noticeDocument.key',
        ])
        .where('noticeDocument.id = :id', {
          id: noticeDocumentId,
        })
        .getOne();

      await this.storageProvider.deleteFile(noticeDocument.key);

      await queryRunner.manager.delete(NoticeDocumentEntity, {
        id: noticeDocumentId,
      });

      if (noticeDocument.case_id) {
        const activeCaseStepLog: CreateGeneralCaseLogDto = {
          case_id: noticeDocument.case_id,
          performed_by_user_id: user.id,
          action_category: ActionCategory.DOCUMENT,
          action_type: ActionType.DOCUMENT_DELETED,
        };

        await this.caseAuditTrailService.createGeneralCaseLog(
          queryRunner.manager,
          activeCaseStepLog,
        );
      }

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
}
