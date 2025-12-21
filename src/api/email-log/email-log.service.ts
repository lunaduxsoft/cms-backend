import {
  Injectable,
  Logger,
  InternalServerErrorException,
  NotFoundException,
  HttpException,
  BadRequestException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { EmailLogEntity } from './entities/email-log.entity';
import { EmailLogListDto } from './dto/email-log-list.dto';
import { EmailLogDto } from './dto/email-log.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CreateEmailLogDto } from './dto/create-email-log.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { validateOrReject, ValidationError } from 'class-validator';
import { extractValidationMessages } from 'src/utils/helper-functions/extract-validation-message.util';

@Injectable()
export class EmailLogService {
  private readonly logger = new Logger(EmailLogService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createLog(
    createEmailLog: CreateEmailLogDto,
    tenantConnection?: DataSource,
    queryRunnerManager?: EntityManager,
  ): Promise<{ id: Uuid }> {
    try {
      const emailLogInstance = plainToInstance(
        CreateEmailLogDto,
        createEmailLog,
      );

      await validateOrReject(emailLogInstance);

      const emailLogRepository = tenantConnection
        ? this.repositoryProvider.getRepository(
            tenantConnection,
            EmailLogEntity,
          )
        : queryRunnerManager.getRepository(EmailLogEntity);

      const emailResult = await emailLogRepository.insert(createEmailLog);
      return { id: emailResult.identifiers[0].id };
    } catch (error) {
      logError('Error creating email log', this.logger, error);

      if (Array.isArray(error) && error[0] instanceof ValidationError) {
        const messages = extractValidationMessages(error);
        throw new BadRequestException(
          `Validation failed: ${messages.join('; ')}`,
        );
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to create email log');
    }
  }

  async updateLog(
    queryRunnerManager: EntityManager,
    id: Uuid,
    updates: { status?: any; error_message?: string },
  ) {
    try {
      const repo = queryRunnerManager.getRepository(EmailLogEntity);
      await repo.update(id, {
        status: updates.status,
        error_message: updates.error_message,
      });
    } catch (error) {
      logError(`Error updating email log ${id}`, this.logger, error);
      throw new InternalServerErrorException('Failed to update email log');
    }
  }

  async getEmailLogs(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EmailLogListDto>> {
    try {
      const emailLogRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailLogEntity,
      );

      const query = await emailLogRepository
        .createQueryBuilder('emailLog')
        .select([
          'emailLog.id',
          'emailLog.recipient_email',
          'emailLog.subject',
          'emailLog.status',
          'emailLog.created_at',
        ])
        .orderBy('emailLog.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['emailLog.recipient_email', 'emailLog.subject'];
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [emailLoglist, metaDto] =
        await applyPaginationAndColumns<EmailLogEntity>(
          query,
          queryParam,
          'emailLog',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(EmailLogListDto, emailLoglist, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching Email Logs', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve Email Logs');
    }
  }

  async getEmailLogById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<{ data: EmailLogDto }> {
    try {
      const emailLogRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EmailLogEntity,
      );

      const emailLog = await emailLogRepository
        .createQueryBuilder('emailLog')
        .select(['emailLog'])
        .where('emailLog.id = :id', { id })
        .getOne();

      if (!emailLog) {
        throw new NotFoundException('Email Log not found');
      }

      return {
        data: plainToInstance(EmailLogDto, emailLog, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching email log with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve email log');
    }
  }
}
