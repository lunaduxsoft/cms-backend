import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { BulkUploadSummaryLogEntity } from './entities/bulk-upload-summary-log.entity';
import { CreateBulkUploadSummaryLog } from './dto/create-bulk-upload-summary-log.dto';
import { Uuid } from 'src/common/types/common.type';
import { BulkUploadQueryParamDto } from './dto/bulk-upload-query-param.dto';
import { BulkUploadSummaryLogListDto } from './dto/bulk-upload-summary-log-list.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { SummaryLogDetailDto } from './dto/summary-log-detail.dto';
import { StatusCountDto } from './dto/status-count.dto';

@Injectable()
export class BulkUploadSummaryLogService {
  private readonly logger = new Logger(BulkUploadSummaryLogService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createSummaryLog(
    tenantConnection: DataSource,
    log: CreateBulkUploadSummaryLog,
    userId: Uuid,
  ): Promise<Uuid> {
    try {
      const summaryLogReposiotry = this.repositoryProvider.getRepository(
        tenantConnection,
        BulkUploadSummaryLogEntity,
      );

      const logResult = await summaryLogReposiotry.insert({
        ...log,
        uploaded: { id: userId },
      });
      return logResult.identifiers[0].id;
    } catch (error) {
      logError('Failed to create Bulk Upload Summary Log', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to create Bulk Upload Summary Log',
      );
    }
  }

  async updateStatusCount(
    tenantConnection: DataSource,
    auditSummaryId: Uuid,
    statusCount: StatusCountDto,
  ): Promise<void> {
    try {
      const summaryLogReposiotry = this.repositoryProvider.getRepository(
        tenantConnection,
        BulkUploadSummaryLogEntity,
      );

      await summaryLogReposiotry.update(auditSummaryId, {
        ...statusCount,
      });
    } catch (error) {
      logError('Failed to update Bulk Upload Summary Logs', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to update Bulk Upload Summary Logs',
      );
    }
  }
  async getSummmaryLogs(
    tenantConnection: DataSource,
    queryParam: BulkUploadQueryParamDto,
  ): Promise<OffsetPaginatedDto<BulkUploadSummaryLogListDto>> {
    try {
      const summaryLogReposiotry = this.repositoryProvider.getRepository(
        tenantConnection,
        BulkUploadSummaryLogEntity,
      );

      const query = await summaryLogReposiotry
        .createQueryBuilder('bulkUploadSummaryLogs')
        .leftJoinAndSelect('bulkUploadSummaryLogs.uploaded', 'uploaded')
        .select([
          'bulkUploadSummaryLogs.id',
          'bulkUploadSummaryLogs.entity_type',
          'bulkUploadSummaryLogs.total',
          'bulkUploadSummaryLogs.success',
          'bulkUploadSummaryLogs.failed',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
          'bulkUploadSummaryLogs.created_at',
        ])
        .orderBy('bulkUploadSummaryLogs.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `role.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<BulkUploadSummaryLogEntity>(
          query,
          queryParam,
          'bulkUploadSummaryLogs',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(BulkUploadSummaryLogListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getSummmaryLogDetail(
    tenantConnection: DataSource,
    bulkSummaryLogId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const summaryLogReposiotry = this.repositoryProvider.getRepository(
        tenantConnection,
        BulkUploadSummaryLogEntity,
      );

      const summaryLogDetail = await summaryLogReposiotry
        .createQueryBuilder('bulkUploadSummaryLog')
        .leftJoinAndSelect(
          'bulkUploadSummaryLog.bulkUploadAuditLog',
          'bulkUploadAuditLog',
        )
        .leftJoinAndSelect('bulkUploadSummaryLog.uploaded', 'uploaded')
        .select([
          'bulkUploadSummaryLog.id',
          'bulkUploadSummaryLog.entity_type',
          'bulkUploadSummaryLog.total',
          'bulkUploadSummaryLog.success',
          'bulkUploadSummaryLog.failed',
          'bulkUploadAuditLog.id',
          'bulkUploadAuditLog.row_number',
          'bulkUploadAuditLog.error_message',
          'uploaded.id',
          'uploaded.first_name',
          'uploaded.middle_name',
          'uploaded.last_name',
          'bulkUploadSummaryLog.created_at',
        ])
        .where('bulkUploadSummaryLog.id = :bulkSummaryLogId', {
          bulkSummaryLogId,
        })
        .getOne();

      return {
        data: plainToInstance(SummaryLogDetailDto, summaryLogDetail, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching summary log detail', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retrieve summary log detail',
      );
    }
  }
}
