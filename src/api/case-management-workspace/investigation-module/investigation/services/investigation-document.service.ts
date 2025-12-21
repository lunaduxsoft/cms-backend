import {
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { StorageProvider } from 'src/api/storage-provider/interface/storage-provider.interface';
import { DataSource } from 'typeorm';
import { UploadInvestigationDocumentDto } from '../dto/upload-investigation-document.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import path from 'path';
import { CreateGeneralCaseLogDto } from 'src/api/case-management/case-audit-trail/dto/create-general-case-log.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { InvestigationDocumentListDto } from '../dto/investigation-document-list.dto';
import { InvestigationDocumentEntity } from '../entities/investigation-document.entity';
import pMap from 'p-map';

@Injectable()
export class InvestigationDocumentService {
  private readonly logger = new Logger(InvestigationDocumentService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async uploadInvestigationDocuments(
    tenantConnection: DataSource,
    investigationDoc: UploadInvestigationDocumentDto,
    files: Express.Multer.File[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const uploadedDocs = [];
    const uploadedKeys: string[] = [];

    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await pMap(
        files,
        async (file) => {
          const docResult = await queryRunner.manager.insert(
            InvestigationDocumentEntity,
            {
              case_id: investigationDoc.case_id,
              investigation_mapping_id:
                investigationDoc.investigation_mapping_id,
              filename: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              uploaded: { id: user.id },
            },
          );

          const docId = docResult.identifiers[0].id;
          const folderPath = `cases/${investigationDoc.case_id}/case-investigation-documents`;
          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${docId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await queryRunner.manager.update(InvestigationDocumentEntity, docId, {
            key,
          });

          uploadedKeys.push(key);
          uploadedDocs.push({
            id: docResult.identifiers[0].id,
            filename: file.originalname,
            key,
          });
        },
        { concurrency: 5 }, // Limit parallelism to 5 files at a time
      );

      const caseLog: CreateGeneralCaseLogDto = {
        case_id: investigationDoc.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_UPLOADED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseLog,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Investigation Document uploaded sucessfully',
        data: uploadedDocs,
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error uploading Case Document : ', this.logger, error);
      // clean up orphaned uploads
      // optional cleanup method
      for (const key of uploadedKeys) {
        try {
          await this.storageProvider.deleteFile(key);
        } catch (cleanupError) {
          this.logger.error(`Failed to clean up file: ${key}`, cleanupError);
        }
      }
      throw new InternalServerErrorException(
        'Failed to upload Investigation Document',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getInvestigationDocuments(
    tenantConnection: DataSource,
    investigationMappingId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const investigationDocumentRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationDocumentEntity,
        );

      const investigationDocuments = await investigationDocumentRepository
        .createQueryBuilder('investigationDocument')
        .leftJoinAndSelect('investigationDocument.uploaded', 'uploaded')
        .select([
          'investigationDocument.id',
          'investigationDocument.investigation_mapping_id',
          'investigationDocument.case_id',
          'investigationDocument.filename',
          'investigationDocument.key',
          'investigationDocument.mimetype',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ])
        .where(
          'investigationDocument.investigation_mapping_id = :investigationMappingId',
          {
            investigationMappingId: investigationMappingId,
          },
        )
        .getMany();

      return {
        data: plainToInstance(
          InvestigationDocumentListDto,
          investigationDocuments,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      logError('Error fetching case documents', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive case documents',
      );
    }
  }

  async deleteInvestigationDocument(
    tenantConnection: DataSource,
    investigationDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const investigationDocumentRepository = queryRunner.manager.getRepository(
        InvestigationDocumentEntity,
      );

      const investigationDocument = await investigationDocumentRepository
        .createQueryBuilder('investigationDocument')
        .select([
          'investigationDocument.id',
          'investigationDocument.case_id',
          'investigationDocument.key',
        ])
        .where('investigationDocument.id = :id', {
          id: investigationDocumentId,
        })
        .getOne();

      await this.storageProvider.deleteFile(investigationDocument.key);

      await queryRunner.manager.delete(InvestigationDocumentEntity, {
        id: investigationDocumentId,
      });

      const caseLog: CreateGeneralCaseLogDto = {
        case_id: investigationDocument.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_DELETED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseLog,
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
}
