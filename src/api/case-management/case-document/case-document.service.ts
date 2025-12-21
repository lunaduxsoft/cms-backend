import {
  ForbiddenException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseDocumentEntity } from './entities/case-document.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StorageProvider } from '../../storage-provider/interface/storage-provider.interface';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { GetPreSignedUploadURL } from './dto/get-presigned-url.dto';
import { ConfirmPresignedUploadDto } from './dto/confirm-presigned-upload.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { plainToInstance } from 'class-transformer';
import { CaseGroupDocumentListDto } from './dto/case-document-list.dto';
import { UploadCaseDocumentDto } from './dto/upload-case-document.dto';
import { CaseAuditTrailService } from 'src/api/case-management/case-audit-trail/case-audit-trail.service';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CreateGeneralCaseLogDto } from '../case-audit-trail/dto/create-general-case-log.dto';
import { GetCaseDocumentParamDto } from './dto/get-case-document-param.dto';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import pMap from 'p-map';
import type { Multer } from 'multer';
import { CaseUtilsService } from '../case/services/case-utils.service';
import { CaseWorkflowGroupDocumentEntity } from '../case-workflow-manager/entities/case-workflow-group-document.entity';
import { CaseWorkflowGroupLevelEntity } from '../case-workflow-manager/entities/case-workflow-group-level.entity';

@Injectable()
export class CaseDocumentService {
  private readonly logger = new Logger(CaseDocumentService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
    private readonly caseUtilsService: CaseUtilsService,
  ) {}

  async uploadDocuments(
    tenantConnection: DataSource,
    files: Express.Multer.File[],
    caseDocument: UploadCaseDocumentDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const uploadedDocs = [];
    const uploadedKeys: string[] = [];

    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const allowedGroupIds = await this.caseUtilsService.getAllowedGroupIds(
        tenantConnection,
        user.id,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_DOCUMENTS,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_DOCUMENTS,
      );

      const caseGroupLevelRepository = queryRunner.manager.getRepository(
        CaseWorkflowGroupLevelEntity,
      );

      const caseGroupLevel = await caseGroupLevelRepository.findOne({
        where: { id: caseDocument.case_group_level_id },
        select: ['group_id'],
      });

      if (
        !caseGroupLevel?.group_id ||
        !allowedGroupIds.includes(caseGroupLevel.group_id)
      ) {
        throw new ForbiddenException(
          'You do not have permission to upload this document',
        );
      }

      await pMap(
        files,
        async (file) => {
          const docResult = await queryRunner.manager.insert(
            CaseDocumentEntity,
            {
              case_id: caseDocument.case_id,
              case_group_level_id: caseDocument.case_group_level_id,
              case_group_document_id: caseDocument.case_group_document_id,
              filename: file.originalname,
              mimetype: file.mimetype,
              size: file.size,
              uploaded: { id: user.id },
            },
          );

          const docId = docResult.identifiers[0].id;
          const folderPath = `cases/${caseDocument.case_id}/case-documents`;
          const extension = path.extname(file.originalname);
          const key = `${folderPath}/${docId}${extension}`;

          await this.storageProvider.uploadFile(
            key,
            file.buffer,
            file.size,
            file.mimetype,
          );

          await queryRunner.manager.update(CaseDocumentEntity, docId, { key });

          uploadedKeys.push(key);
          uploadedDocs.push({
            id: docId,
            filename: file.originalname,
            key,
          });
        },
        { concurrency: 5 }, // Limit parallelism to 5 files at a time
      );

      // for (const file of files) {
      //   const docResult = await queryRunner.manager.insert(CaseDocumentEntity, {
      //     case_id: caseDocument.case_id,
      //     case_group_level_id: caseDocument.case_group_level_id,
      //     case_group_document_id: caseDocument.case_group_document_id,
      //     filename: file.originalname,
      //     mimetype: file.mimetype,
      //     size: file.size,
      //     uploaded: { id: user.id },
      //   });

      //   const docId = docResult.identifiers[0].id;
      //   const folderPath = `cases/${caseDocument.case_id}/case-documents`;
      //   const extension = path.extname(file.originalname);
      //   const key = `${folderPath}/${docId}${extension}`;

      //   await this.storageProvider.uploadFile(
      //     key,
      //     file.buffer,
      //     file.size,
      //     file.mimetype,
      //   );

      //   await queryRunner.manager.update(CaseDocumentEntity, docId, { key });

      //   uploadedKeys.push(key);
      //   uploadedDocs.push({
      //     id: docResult.identifiers[0].id,
      //     filename: file.originalname,
      //     key,
      //   });
      // }

      await queryRunner.manager.update(
        CaseWorkflowGroupDocumentEntity,
        caseDocument.case_group_document_id,
        { is_uploaded: true },
      );

      const activeCaseStepLog: CreateGeneralCaseLogDto = {
        case_id: caseDocument.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_UPLOADED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        activeCaseStepLog,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Case Document uploaded sucessfully',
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
          console.error(`Failed to clean up file: ${key}`, cleanupError);
        }
      }
      throw new InternalServerErrorException('Failed to upload Case Document');
    } finally {
      await queryRunner.release();
    }
  }

  async deleteCaseDocument(
    tenantConnection: DataSource,
    caseDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const caseDocumentRepository =
        queryRunner.manager.getRepository(CaseDocumentEntity);

      const caseDocument = await caseDocumentRepository
        .createQueryBuilder('caseDocument')
        .select([
          'caseDocument.id',
          'caseDocument.case_id',
          'caseDocument.case_group_level_id',
          'caseDocument.key',
        ])
        .where('caseDocument.id = :id', { id: caseDocumentId })
        .getOne();

      const caseGroupLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowGroupLevelEntity,
      );

      const caseGroupLevel = await caseGroupLevelRepository.findOne({
        where: { id: caseDocument.case_group_level_id },
        select: ['group_id'],
      });

      const allowedGroupIds = await this.caseUtilsService.getAllowedGroupIds(
        tenantConnection,
        user.id,
        PermissionKey.CASE_MANAGEMENT_FRAUD_DELETE_OWN_GROUP_DOCUMENTS,
        PermissionKey.CASE_MANAGEMENT_FRAUD_DELETE_OTHER_GROUP_DOCUMENTS,
      );

      if (
        !caseGroupLevel?.group_id ||
        !allowedGroupIds.includes(caseGroupLevel.group_id)
      ) {
        throw new ForbiddenException(
          'You do not have permission to delete this document',
        );
      }

      await this.storageProvider.deleteFile(caseDocument.key);

      await queryRunner.manager.delete(CaseDocumentEntity, {
        id: caseDocumentId,
      });

      const activeCaseStepLog: CreateGeneralCaseLogDto = {
        case_id: caseDocument.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_DELETED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        activeCaseStepLog,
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

  async getPresignedUploadUrl(
    getPresignedUploadUrl: GetPreSignedUploadURL,
  ): Promise<CommonResponseDto> {
    try {
      const uuid = uuidv4();
      const folderPath = `cases/${getPresignedUploadUrl.case_id}/documents`;
      const extension = path.extname(getPresignedUploadUrl.filename);
      const key = `${folderPath}/${uuid}${extension}`;

      const url = await this.storageProvider.getPresignedUploadUrl(key);

      return {
        message: 'Presigned url and key',
        data: url,
      };
    } catch (error) {
      logError('Error generating presigned upload url', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to generate  presigned upload url',
      );
    }
  }

  async confirmPresignedUpload(
    tenantConnection: DataSource,
    confirmPresignedUpload: ConfirmPresignedUploadDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      await queryRunner.manager.insert(CaseDocumentEntity, {
        ...confirmPresignedUpload,
        uploaded_via_presigned_url: true,
        uploaded: { id: user.id },
      });

      await queryRunner.manager.update(
        CaseWorkflowGroupDocumentEntity,
        confirmPresignedUpload.case_group_document_id,
        { is_uploaded: true },
      );

      const activeCaseStepLog: CreateGeneralCaseLogDto = {
        case_id: confirmPresignedUpload.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_UPLOADED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        activeCaseStepLog,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Document upload confirmed successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Upload to MinIO failed`, this.logger, error);
      throw new InternalServerErrorException('Failed to upload to Minio');
    } finally {
      await queryRunner.release();
    }
  }

  async getCaseDocuments(
    tenantConnection: DataSource,
    queryParam: GetCaseDocumentParamDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const groupDocumentRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseWorkflowGroupDocumentEntity,
      );

      const allowedGroupIds = await this.caseUtilsService.getAllowedGroupIds(
        tenantConnection,
        user.id,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OWN_GROUP_DOCUMENTS,
        PermissionKey.CASE_MANAGEMENT_FRAUD_MANAGE_OTHER_GROUP_DOCUMENTS,
      );

      if (!allowedGroupIds.length) {
        return { data: [] };
      }

      const caseDocuments = await groupDocumentRepository
        .createQueryBuilder('caseGroupDocument')
        .leftJoinAndSelect('caseGroupDocument.case_document', 'case_document')
        .leftJoinAndSelect(
          'caseGroupDocument.case_group_level',
          'case_group_level',
        )
        .leftJoinAndSelect('case_group_level.group', 'group')
        .leftJoinAndSelect('case_document.uploaded', 'uploaded')
        .select([
          'caseGroupDocument.id',
          'caseGroupDocument.case_id',
          'caseGroupDocument.name',
          'caseGroupDocument.description',
          'caseGroupDocument.isMandatory',
          'case_group_level.id',
          'case_group_level.sequence_order',
          'group.id',
          'group.name',
          'case_document.id',
          'case_document.filename',
          'case_document.key',
          'case_document.mimetype',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ])
        .where('caseGroupDocument.case_id = :caseId', {
          caseId: queryParam.caseId,
        })
        .andWhere('group.id IN (:...allowedGroupIds)', { allowedGroupIds })
        .orderBy('case_group_level.sequence_order', 'ASC')
        .getMany();

      return {
        data: plainToInstance(CaseGroupDocumentListDto, caseDocuments, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching case documents', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive case documents',
      );
    }
  }
}
