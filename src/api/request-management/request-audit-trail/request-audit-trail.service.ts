import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import {
  ActionCategory,
  ActionType,
} from 'src/constants/enums/audit-trail.enums';
import { DataSource, EntityManager } from 'typeorm';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { validateOrReject, ValidationError } from 'class-validator';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { RequestAuditTrailEntity } from './entities/request-audit-trail.entity';
import { CreateRequestStepLogDto } from './dto/create-request-step-log.dto';
import { CreateGeneralRequestLogDto } from './dto/create-general-request-log.dto';
import { RequestAuditTraliListDto } from './dto/request-audit-trail-list.dto';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class RequestAuditTrailService {
  private readonly logger = new Logger(RequestAuditTrailService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createRequestLog(
    queryRunnerManager: EntityManager,
    requestID: Uuid,
    performedByUserId: Uuid,
    actionCategory: ActionCategory,
    actionType: ActionType,
  ) {
    try {
      const requestAuditTrailRepository = queryRunnerManager.getRepository(
        RequestAuditTrailEntity,
      );

      await requestAuditTrailRepository.insert({
        request_id: requestID,
        performed_by_user_id: performedByUserId,
        action_category: actionCategory,
        action_type: actionType,
      });
    } catch (error) {
      logError(
        'Error creating request creation audit log ',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to create request creation audit log',
      );
    }
  }

  async createRequestStepLog(
    queryRunnerManager: EntityManager,
    requestStepLog: CreateRequestStepLogDto,
  ) {
    try {
      const requestAuditTrailRepository = queryRunnerManager.getRepository(
        RequestAuditTrailEntity,
      );

      const requestStepLogInstance = plainToInstance(
        CreateRequestStepLogDto,
        requestStepLog,
      );

      await validateOrReject(requestStepLogInstance);

      await requestAuditTrailRepository.insert({
        ...requestStepLog,
      });
    } catch (error) {
      logError(
        'Error creating approval workflow audit log',
        this.logger,
        error,
      );

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create approval workflow audit log',
          );
    }
  }

  async createGeneralRequestLog(
    queryRunnerManager: EntityManager,
    requestLog: CreateGeneralRequestLogDto,
  ) {
    try {
      const requestAuditTrailRepository = queryRunnerManager.getRepository(
        RequestAuditTrailEntity,
      );

      const caseLogInstance = plainToInstance(
        CreateGeneralRequestLogDto,
        requestLog,
      );

      await validateOrReject(caseLogInstance);

      await requestAuditTrailRepository.insert({
        ...requestLog,
      });
    } catch (error) {
      logError('Error creating request audit log', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to create request audit log',
          );
    }
  }

  async getAllRequestLogs(
    tenantConnection: DataSource,
    requestId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RequestAuditTraliListDto>> {
    try {
      const requestAuditTrailRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestAuditTrailEntity,
      );

      const query = await requestAuditTrailRepository
        .createQueryBuilder('requestAuditTrail')
        .leftJoinAndSelect(
          'requestAuditTrail.performed_by_user',
          'performed_by_user',
        )
        .leftJoinAndSelect(
          'requestAuditTrail.assigned_to_user',
          'assigned_to_user',
        )
        .select([
          'requestAuditTrail',
          'performed_by_user.first_name',
          'performed_by_user.middle_name',
          'performed_by_user.last_name',
          'assigned_to_user.first_name',
          'assigned_to_user.middle_name',
          'assigned_to_user.last_name',
        ])
        .orderBy('requestAuditTrail.created_at', 'ASC')
        .where('requestAuditTrail.request_id= :id', { id: requestId });

      if (queryParam.q) {
        const searchFields = [
          'requestAuditTrail.request_id',
          'requestAuditTrail.action_category',
          'requestAuditTrail.action_type',
          'performed_by_user.first_name',
          'performed_by_user.middle_name',
          'performed_by_user.last_name',
          'assigned_to_user.first_name',
          'assigned_to_user.middle_name',
          'assigned_to_user.last_name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<RequestAuditTrailEntity>(
          query,
          queryParam,
          'requestAuditTrail',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(RequestAuditTraliListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching request logs', error);
      throw new InternalServerErrorException('Failed to retrieve request logs');
    }
  }
}
