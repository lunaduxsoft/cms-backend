import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  Inject,
  HttpException,
} from '@nestjs/common';
import { DataSource, EntityManager, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CreateCaseNoticeDto } from './dto/create-case-notice.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CaseNoticeEntity } from './entities/case-notice.entity';
import { StorageProvider } from '../storage-provider/interface/storage-provider.interface';
import { CaseAuditTrailService } from '../case-management/case-audit-trail/case-audit-trail.service';
import { CaseNoticeDocumentEntity } from './entities/case-notice-document.entity';
import * as path from 'path';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { CaseNoticeListDto } from './dto/case-notice-list.dto';
import { CaseNoticeDto } from './dto/case-notice.dto';
import { UpdateCaseNoticeDto } from './dto/update-case-notice.dto';
import { CreateGeneralCaseLogDto } from '../case-management/case-audit-trail/dto/create-general-case-log.dto';

@Injectable()
export class CaseNoticeService {
  private readonly logger = new Logger(CaseNoticeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
    private readonly caseAuditTrailService: CaseAuditTrailService,
  ) {}

  async create(
    tenantConnection: DataSource,
    // tenantSchema: string,
    createData: CreateCaseNoticeDto,
    documents: Express.Multer.File[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const caseNoticeRepository =
        queryRunner.manager.getRepository(CaseNoticeEntity);

      const caseNotice = await caseNoticeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      await this.uploadCaseNoticeAttachment(
        queryRunner.manager,
        caseNotice.identifiers[0].id,
        createData.case_id,
        documents,
        user.id,
      );

      const caseNoticeLog: CreateGeneralCaseLogDto = {
        case_id: createData.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.NOTICE,
        action_type: ActionType.NOTICE_CREATED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseNoticeLog,
      );

      await queryRunner.commitTransaction();

      return {
        message: 'Case Notice created successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new Case Notice', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Create Case Notice');
    } finally {
      await queryRunner.release();
    }
  }

  private async uploadCaseNoticeAttachment(
    queryRunnerManager: EntityManager,
    caseNoticeId: Uuid,
    caseId: Uuid,
    documents: Express.Multer.File[],
    userId: Uuid,
  ) {
    try {
      for (const attachment of documents) {
        const docResult = await queryRunnerManager.insert(
          CaseNoticeDocumentEntity,
          {
            case_notice_id: caseNoticeId,
            filename: attachment.originalname,
            mimetype: attachment.mimetype,
            size: attachment.size,
            uploaded: { id: userId },
          },
        );

        const docId = docResult.identifiers[0].id;
        const folderPath = `cases/${caseId}/case-notice-documents`;
        const extension = path.extname(attachment.originalname);
        const key = `${folderPath}/${docId}${extension}`;

        await this.storageProvider.uploadFile(
          key,
          attachment.buffer,
          attachment.size,
          attachment.mimetype,
        );

        await queryRunnerManager.update(CaseNoticeDocumentEntity, docId, {
          key,
        });
      }
    } catch (error) {
      logError('Error uplaoding Case Notice Documents', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to upload Case Notice Documents',
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    caseId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseNoticeListDto>> {
    try {
      const caseNoticeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseNoticeEntity,
      );
      const query = await caseNoticeRepository
        .createQueryBuilder('caseNotice')
        .leftJoinAndSelect('caseNotice.notice_type', 'notice_type')
        .leftJoinAndSelect('caseNotice.notice_channel', 'notice_channel')
        .leftJoinAndSelect('caseNotice.created', 'created')
        .select([
          'caseNotice.id',
          'caseNotice.case_id',
          'caseNotice.issued_at',
          'caseNotice.due_date',
          'caseNotice.created_at',
          'caseNotice.updated_at',
          'notice_type.id',
          'notice_type.name',
          'notice_channel.id',
          'notice_channel.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .orderBy('caseNotice.created_at', 'DESC')
        .where('caseNotice.case_id = :id', { id: caseId });

      if (queryParam.q) {
        const searchFields = [
          'caseNotice.issued_at',
          'caseNotice.due_date',
          'notice_type.name',
          'notice_channel.name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<CaseNoticeEntity>(
        query,
        queryParam,
        'caseNotice',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(CaseNoticeListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const caseNoticeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseNoticeEntity,
      );
      const caseNoticeExists = await caseNoticeRepository
        .createQueryBuilder('caseNotice')
        .leftJoinAndSelect('caseNotice.notice_type', 'notice_type')
        .leftJoinAndSelect('caseNotice.notice_channel', 'notice_channel')
        .leftJoinAndSelect(
          'caseNotice.case_notice_document',
          'case_notice_document',
        )
        .leftJoinAndSelect('case_notice_document.uploaded', 'uploaded')
        .leftJoinAndSelect('caseNotice.created', 'created')
        .leftJoinAndSelect('caseNotice.updated', 'updated')
        .select([
          'caseNotice.id',
          'caseNotice.case_id',
          'caseNotice.remarks',
          'caseNotice.issued_at',
          'caseNotice.due_date',
          'caseNotice.created_at',
          'caseNotice.updated_at',
          'notice_type.id',
          'notice_type.name',
          'notice_channel.id',
          'notice_channel.name',
          'case_notice_document.id',
          'case_notice_document.filename',
          'case_notice_document.key',
          'case_notice_document.mimetype',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ])
        .where('caseNotice.id = :id', { id })
        .getOne();

      if (!caseNoticeExists) {
        throw new NotFoundException('Case Notice does not exist');
      }
      return {
        data: plainToInstance(CaseNoticeDto, caseNoticeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error fetching Case Notice with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Case Notice');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateCaseNoticeDto,
    documents: Express.Multer.File[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const caseNoticeRepository =
        queryRunner.manager.getRepository(CaseNoticeEntity);

      const caseNotice = await caseNoticeRepository.update(id, {
        ...updateData,
        updated: { id: user.id },
      });

      await this.uploadCaseNoticeAttachment(
        queryRunner.manager,
        id,
        updateData.case_id,
        documents,
        user.id,
      );

      const caseNoticeLog: CreateGeneralCaseLogDto = {
        case_id: updateData.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.NOTICE,
        action_type: ActionType.NOTICE_UPDATED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseNoticeLog,
      );

      await queryRunner.commitTransaction();

      if (caseNotice.affected === 0) {
        throw new NotFoundException('Case Notice does not exist');
      }
      return {
        message: 'Case Notice updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error(`Error updating Case Notice with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Case Notice');
    } finally {
      await queryRunner.release();
    }
  }

  async deleteCaseNoticeDocument(
    tenantConnection: DataSource,
    noticeDocumentId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const noticeDocumentRepository = queryRunner.manager.getRepository(
        CaseNoticeDocumentEntity,
      );

      const noticeDocument = await noticeDocumentRepository
        .createQueryBuilder('caseNoticeDocument')
        .leftJoinAndSelect('caseNoticeDocument.case_notice', 'case_notice')
        .select([
          'caseNoticeDocument.id',
          'caseNoticeDocument.key',
          'case_notice.case_id',
        ])
        .where('caseNoticeDocument.id = :id', { id: noticeDocumentId })
        .getOne();

      await this.storageProvider.deleteFile(noticeDocument.key);

      await queryRunner.manager.delete(CaseNoticeDocumentEntity, {
        id: noticeDocument.id,
      });

      const caseNoticeLog: CreateGeneralCaseLogDto = {
        case_id: noticeDocument.case_notice.case_id,
        performed_by_user_id: user.id,
        action_category: ActionCategory.DOCUMENT,
        action_type: ActionType.DOCUMENT_UPLOADED,
      };

      await this.caseAuditTrailService.createGeneralCaseLog(
        queryRunner.manager,
        caseNoticeLog,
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
