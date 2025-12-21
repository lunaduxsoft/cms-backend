import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { RequestWorkflowUpdateRuleEntity } from '../entities/request-workflow-update-rule.entity';
import { RequestWorkflowUpdateRuleListDto } from '../dto/request-workflow-update-rule-list.dto';
import { RequestWorkflowUpdateRuleDto } from '../dto/request-workflow-update-rule.dto';
import { RequestWorkflowPlaceholder } from 'src/constants/enums/request-management/request-workflow.enums';

@Injectable()
export class RequestWorkflowUpdateRuleService {
  private readonly logger = new Logger(RequestWorkflowUpdateRuleService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RequestWorkflowUpdateRuleListDto>> {
    try {
      const requestWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowUpdateRuleEntity,
        );

      const query = requestWorkflowUpdateRepository
        .createQueryBuilder('requestWorkflowUpdateRule')
        .select([
          'requestWorkflowUpdateRule.id',
          'requestWorkflowUpdateRule.name',
          'requestWorkflowUpdateRule.description',
          'requestWorkflowUpdateRule.is_active',
          'requestWorkflowUpdateRule.sequence_order',
          'requestWorkflowUpdateRule.created_at',
        ])
        .orderBy('requestWorkflowUpdateRule.is_active', 'DESC')
        .addOrderBy('requestWorkflowUpdateRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('requestWorkflowUpdateRule.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<RequestWorkflowUpdateRuleEntity>(
          query,
          queryParam,
          'requestWorkflowUpdateRule',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(RequestWorkflowUpdateRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Request WorkFlow Update Rules', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Request WorkFlow Update Rules',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const requestWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowUpdateRuleEntity,
        );

      const requestWorkflowUpdateRule = await requestWorkflowUpdateRepository
        .createQueryBuilder('requestWorkflowUpdateRule')
        .leftJoinAndSelect(
          'requestWorkflowUpdateRule.request_workflow_update_condition',
          'request_workflow_update_condition',
        )
        .leftJoinAndSelect(
          'requestWorkflowUpdateRule.request_workflow_update_notification_action',
          'request_workflow_update_notification_action',
        )
        .leftJoinAndSelect('requestWorkflowUpdateRule.created', 'created')
        .leftJoinAndSelect('requestWorkflowUpdateRule.updated', 'updated')
        .where('requestWorkflowUpdateRule.id = :id', { id })
        .select([
          'requestWorkflowUpdateRule',
          'request_workflow_update_condition',
          'request_workflow_update_notification_action',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!requestWorkflowUpdateRule)
        throw new NotFoundException(
          'Request WorkFlow Update Rule does not exist',
        );
      return {
        data: plainToInstance(
          RequestWorkflowUpdateRuleDto,
          requestWorkflowUpdateRule,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error retrieving Request WorkFlow Update Rule ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Request WorkFlow Update Rule',
          );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIds: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestWorkflowUpdateRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowUpdateRuleEntity,
        );
      const result = await requestWorkflowUpdateRepository.update(
        { id: In(updateIds.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }
      return { message: 'Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error toggling status for IDs ${updateIds}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }

  async getRequestWorkflowPlaceholders(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(RequestWorkflowPlaceholder),
      };
    } catch (error) {
      logError(
        'Error retrieving Request Workflow Placeholders',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Request Workflow Placeholders',
      );
    }
  }
}
