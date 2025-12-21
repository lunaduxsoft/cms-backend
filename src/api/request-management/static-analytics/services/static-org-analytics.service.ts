import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { RequestStatus } from 'src/constants/enums/request-management/request.enum';
import { RequestEntity } from '../../request/entities/request.entity';
import { StaticAnalyticsQueryOptionsDto } from '../dto/static-analytics-query-params.dto';

@Injectable()
export class RequestStaticOrgAnalyticsService {
  private readonly logger = new Logger(RequestStaticOrgAnalyticsService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async unsubmitted(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .where('request.status = :status', {
          status: RequestStatus.UNSUBMITTED,
        });

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Unsubmitted Requests Count', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Unsubmitted Requests Count',
      );
    }
  }

  async awaitingApproval(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .where('request.status = :status', {
          status: RequestStatus.AWAITING_APPROVAL,
        });

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();
      return {
        data: requests,
      };
    } catch (error) {
      logError(
        'Error fetching Awaiting Approval Requests Count',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to fetch Awaiting Approval Requests Count',
      );
    }
  }

  async approved(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .where('request.status = :status', {
          status: RequestStatus.APPROVED,
        });

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getCount();
      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Approved Requests Count', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Approved Requests Count',
      );
    }
  }

  async formTypeBreakup(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .leftJoinAndSelect('request.form_type', 'form_type')
        .select('COUNT(*)', 'count')
        .addSelect('form_type.name', 'label')
        .groupBy('form_type.name');

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getRawMany();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Request Type Breakup', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Request Type Breakup',
      );
    }
  }

  async statusWiseBreakup(
    tenantConnection: DataSource,
    queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RequestEntity,
      );

      const query = await requestRepository
        .createQueryBuilder('request')
        .select('COUNT(*)', 'count')
        .addSelect('request.status', 'label')
        .groupBy('request.status');

      if (queryParam.fromDate) {
        query.andWhere('request.created_at >= :fromDate', {
          fromDate: queryParam.fromDate,
        });
      }
      if (queryParam.toDate) {
        query.andWhere('request.created_at <= :toDate', {
          toDate: queryParam.toDate,
        });
      }

      const requests = await query.getRawMany();

      return {
        data: requests,
      };
    } catch (error) {
      logError('Error fetching Request Type Breakup', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Request Type Breakup',
      );
    }
  }
}
