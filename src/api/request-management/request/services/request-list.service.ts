import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { RequestListFetchService } from './request-list-fetch.service';
import { plainToInstance } from 'class-transformer';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { DataSource } from 'typeorm';
import { RequestListDto } from '../dto/request-list.dto';
import { RequestQueryOptionsDto } from '../dto/request-query-options.dto';
import { RequestEntity } from '../entities/request.entity';
import { CaseFilterDto } from 'src/api/case-management/case/dto/case-filter.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RequestFilterFields } from '../../constants/request-filter-fields.constant';

@Injectable()
export class RequestListService {
  private readonly logger = new Logger(RequestListService.name);

  constructor(
    private readonly requestListFetchService: RequestListFetchService,
  ) {}

  async getAllRequests(
    tenantConnection: DataSource,
    queryParam: RequestQueryOptionsDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<RequestListDto>> {
    try {
      const query =
        this.requestListFetchService.buildBaseRequestQuery(tenantConnection);

      this.requestListFetchService.applyRequestTabFilter(
        query,
        queryParam,
        user,
      );

      this.requestListFetchService.applySearchFilter(query, queryParam.q);

      const [requestList, metaDto] =
        await applyPaginationAndColumns<RequestEntity>(
          query,
          queryParam,
          'request',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      requestList.forEach((req) => {
        req.request_assignment = req.request_assignment.filter(
          (r) => r.is_active,
        );
      });

      return new OffsetPaginatedDto(
        plainToInstance(RequestListDto, requestList, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getColumns(tenantConnection: DataSource): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const filters = [];

      const fieldPromises = RequestFilterFields.map(async (field) => {
        if (field.foreign_key) {
          const values = await queryRunner.manager
            .getRepository(field.reference)
            .createQueryBuilder()
            .select(field.selectKey)
            .orderBy('created_at', 'ASC')
            .getRawMany();

          return {
            ...field,
            values,
          };
        } else {
          return field;
        }
      });

      const resolvedFields = await Promise.all(fieldPromises);
      filters.push(...resolvedFields);

      await queryRunner.commitTransaction();
      return {
        data: filters,
      };
    } catch (error) {
      logError('Error fetching request filter metadata', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw new InternalServerErrorException(
        'Failed to fetch request filter metadata',
      );
    }
  }

  async getFilteredRequests(
    tenantConnection: DataSource,
    queryParam: RequestQueryOptionsDto,
    filterGroups: CaseFilterDto,
    user: MinimalUserDto,
  ): Promise<OffsetPaginatedDto<RequestListDto>> {
    try {
      const query =
        this.requestListFetchService.buildBaseRequestQuery(tenantConnection);
      this.requestListFetchService.applyRequestTabFilter(
        query,
        queryParam,
        user,
      );
      this.requestListFetchService.applyDynamicFilters(query, filterGroups);
      this.requestListFetchService.applySearchFilter(query, queryParam.q);

      const [requestList, metaDto] =
        await applyPaginationAndColumns<RequestEntity>(
          query,
          queryParam,
          'request',
          { skipCount: false, takeAll: false },
        );

      requestList.forEach((req) => {
        req.request_assignment = req.request_assignment.filter(
          (r) => r.is_active,
        );
      });

      return new OffsetPaginatedDto(
        plainToInstance(RequestListDto, requestList, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching filtered requests', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch filtered requests',
      );
    }
  }
}
