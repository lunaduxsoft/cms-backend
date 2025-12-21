import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource, In } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { RequestWorkflowSubmissionRuleListDto } from '../dto/request-workflow-submission-rule-list.dto';
import { RequestWorkflowSubmissionRuleEntity } from '../entities/request-workflow-submission-rule.entity';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RequestWorkflowSubmissionRuleDto } from '../dto/request-workflow-submission-rule.dto';
import { RequestWorkflowPlaceholder } from 'src/constants/enums/request-management/request-workflow.enums';
@Injectable()
export class RequestWorkflowSubmissionRuleService {
  private readonly logger = new Logger(
    RequestWorkflowSubmissionRuleService.name,
  );

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RequestWorkflowSubmissionRuleListDto>> {
    try {
      const requestWorkflowSubmissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowSubmissionRuleEntity,
        );
      const query = requestWorkflowSubmissionRepository
        .createQueryBuilder('requestWorkflowSubmissionRule')
        .select([
          'requestWorkflowSubmissionRule.id',
          'requestWorkflowSubmissionRule.name',
          'requestWorkflowSubmissionRule.description',
          'requestWorkflowSubmissionRule.is_active',
          'requestWorkflowSubmissionRule.sequence_order',
          'requestWorkflowSubmissionRule.created_at',
        ])
        .orderBy('requestWorkflowSubmissionRule.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('requestWorkflowSubmissionRule.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<RequestWorkflowSubmissionRuleEntity>(
          query,
          queryParam,
          'requestWorkflowSubmissionRule',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(RequestWorkflowSubmissionRuleListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error(
        'Error fetching Request WorkFlow Submission Rules',
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Request WorkFlow Submission Rules',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const requestWorkflowSubmissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowSubmissionRuleEntity,
        );

      const requestWorkflowSubmissionRule =
        await requestWorkflowSubmissionRepository
          .createQueryBuilder('requestWorkflowSubmissionRule')
          .leftJoinAndSelect(
            'requestWorkflowSubmissionRule.request_workflow_submission_condition',
            'request_workflow_submission_condition',
          )
          .leftJoinAndSelect(
            'requestWorkflowSubmissionRule.request_workflow_submission_notification_action',
            'request_workflow_submission_notification_action',
          )
          .leftJoinAndSelect('requestWorkflowSubmissionRule.created', 'created')
          .leftJoinAndSelect('requestWorkflowSubmissionRule.updated', 'updated')
          .where('requestWorkflowSubmissionRule.id = :id', { id })
          .select([
            'requestWorkflowSubmissionRule',
            'request_workflow_submission_condition',
            'request_workflow_submission_notification_action',
            'created.first_name',
            'created.middle_name',
            'created.last_name',
            'updated.first_name',
            'updated.middle_name',
            'updated.last_name',
          ])
          .getOne();

      if (!requestWorkflowSubmissionRule)
        throw new NotFoundException(
          'Request WorkFlow Submission Rule does not exist',
        );
      return {
        data: plainToInstance(
          RequestWorkflowSubmissionRuleDto,
          requestWorkflowSubmissionRule,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error retrieving Request WorkFlow Submission Rule ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Request WorkFlow Submission Rule',
          );
    }
  }

  async reorderRequestWorkflowSubmissionRule(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(RequestWorkflowSubmissionRuleEntity)
        .createQueryBuilder('requestWorkflowSubmissionRule')
        .where('requestWorkflowSubmissionRule.id = :id', {
          id: reorderedWorflow.id,
        })
        .select([
          'requestWorkflowSubmissionRule.id as id',
          'requestWorkflowSubmissionRule.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Request WorkFlow Submission Rule with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(RequestWorkflowSubmissionRuleEntity)
        // .set({
        //   sequence_order: () =>
        //     `-1 * EXTRACT(EPOCH FROM clock_timestamp())::int`,
        // })
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(RequestWorkflowSubmissionRuleEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      } else if (newOrder < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up
        await queryRunner.manager
          .createQueryBuilder()
          .update(RequestWorkflowSubmissionRuleEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              currentOrder,
              newOrder,
            },
          )
          .execute();
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(RequestWorkflowSubmissionRuleEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Request WorkFlow Submission Rule successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        `Error re ordering Request WorkFlow Submission Rule`,
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        `Failed to re order Request WorkFlow Submission Rule :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIds: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const requestWorkflowSubmissionRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          RequestWorkflowSubmissionRuleEntity,
        );
      const result = await requestWorkflowSubmissionRepository.update(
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

  async getRequestSubmissionPlaceholders(): Promise<CommonResponseDto> {
    try {
      const placeholders = Object.values(RequestWorkflowPlaceholder);

      return {
        data: placeholders,
      };
    } catch (error) {
      logError(
        'Error retrieving Request Submission Placeholders',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Request Submission Placeholders',
      );
    }
  }
}
