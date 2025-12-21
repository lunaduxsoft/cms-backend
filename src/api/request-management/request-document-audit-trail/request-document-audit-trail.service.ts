import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { DataSource, EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { CreateRequestDocumentLogDto } from './dto/create-request-document-log.dto';
import { RequestDocumentAuditTrailEntity } from './entity/request-document-audit-trail.entity';
import { RequestDocumentAuditTraliListDto } from './dto/request-document-audit-trail-list.dto';
import { validateOrReject, ValidationError } from 'class-validator';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';
import { StorageProvider } from 'src/api/storage-provider/interface/storage-provider.interface';

@Injectable()
export class RequestDocumentAuditTrailService {
  private readonly logger = new Logger(RequestDocumentAuditTrailService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @Inject('STORAGE_PROVIDER')
    private readonly storageProvider: StorageProvider,
  ) {}

  async createRequestDocumentLog(
    queryRunnerManager: EntityManager,
    requestDocumentLog: CreateRequestDocumentLogDto,
  ) {
    try {
      const requestDocumentAuditTrailRepository =
        queryRunnerManager.getRepository(RequestDocumentAuditTrailEntity);

      const requestDocLogInstance = plainToInstance(
        CreateRequestDocumentLogDto,
        requestDocumentLog,
      );

      await validateOrReject(requestDocLogInstance);

      await requestDocumentAuditTrailRepository.insert({
        ...requestDocumentLog,
      });
    } catch (error) {
      logError('Error creating request document audit log', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create request document audit log',
          );
    }
  }

  async getAllRequestDocumentLogs(
    tenantConnection: DataSource,
    requestId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RequestDocumentAuditTraliListDto>> {
    try {
      const requestDocumentAuditTrailRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestDocumentAuditTrailEntity,
        );

      const query = await requestDocumentAuditTrailRepository
        .createQueryBuilder('requestDocumentAuditTrail')
        .select(['requestDocumentAuditTrail'])
        .orderBy('requestDocumentAuditTrail.uploaded_at', 'ASC')
        .where('requestDocumentAuditTrail.request_id= :id', { id: requestId });

      const [list, metaDto] =
        await applyPaginationAndColumns<RequestDocumentAuditTrailEntity>(
          query,
          queryParam,
          'requestDocumentAuditTrail',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      const documentsWithUrls = await Promise.all(
        list.map(async (doc) => {
          const downloadUrl =
            await this.storageProvider.getPresignedDownloadUrl(doc.key);
          return { ...doc, downloadUrl };
        }),
      );

      return new OffsetPaginatedDto(
        plainToInstance(RequestDocumentAuditTraliListDto, documentsWithUrls, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching request document logs', error);
      throw new InternalServerErrorException(
        'Failed to retrieve request document logs',
      );
    }
  }
}
