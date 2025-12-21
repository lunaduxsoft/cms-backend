import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { Uuid } from 'aws-sdk/clients/groundstation';
import { plainToInstance } from 'class-transformer';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { DataSource, In } from 'typeorm';
import { ApprovalWorkflowEntity } from '../entities/approval-workflow.entity';
import { ApprovalWorkflowListDto } from '../dto/approval-workflow-list.dto';
import { ApprovalWorkflowDto } from '../dto/approval-workflow.dto';
import { ApproverType } from 'src/constants/enums/request-management/request.enum';

@Injectable()
export class ApprovalWorkflowService {
  private readonly logger = new Logger(ApprovalWorkflowService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ApprovalWorkflowListDto>> {
    try {
      const approvalWorkflowRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ApprovalWorkflowEntity,
      );

      const query = approvalWorkflowRepository
        .createQueryBuilder('approvalWorkflow')
        .select([
          'approvalWorkflow.id',
          'approvalWorkflow.name',
          'approvalWorkflow.description',
          'approvalWorkflow.is_active',
          'approvalWorkflow.sequence_order',
          'approvalWorkflow.created_at',
        ])
        .orderBy('approvalWorkflow.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('approvalWorkflow.name ILIKE :q', {
          q: `%${queryParam.q}%`,
        });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<ApprovalWorkflowEntity>(
          query,
          queryParam,
          'approvalWorkflow',
          { skipCount: false, takeAll: false },
        );
      return new OffsetPaginatedDto(
        plainToInstance(ApprovalWorkflowListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Approval WorkFlow', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Approval WorkFlow',
      );
    }
  }

  async getById(
    tenantConnection: DataSource,
    approvalWorkflowId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const approvalWorkflowRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ApprovalWorkflowEntity,
      );

      const approvalWorkflow = await approvalWorkflowRepository
        .createQueryBuilder('approvalWorkflow')
        .leftJoinAndSelect(
          'approvalWorkflow.approval_workflow_condition',
          'approval_workflow_condition',
        )
        .leftJoinAndSelect(
          'approvalWorkflow.approval_workflow_levels',
          'approval_workflow_levels',
        )
        .leftJoinAndSelect('approvalWorkflow.created', 'created')
        .leftJoinAndSelect('approvalWorkflow.updated', 'updated')
        .where('approvalWorkflow.id = :approvalWorkflowId', {
          approvalWorkflowId,
        })
        .select([
          'approvalWorkflow',
          'approval_workflow_condition',
          'approval_workflow_levels',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .getOne();

      if (!approvalWorkflow)
        throw new NotFoundException('Approval WorkFlow does not exist');
      return {
        data: plainToInstance(ApprovalWorkflowDto, approvalWorkflow, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error retrieving Approval WorkFlow Rule`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retrieve Approval WorkFlow',
          );
    }
  }

  async reorderApprovalWorkflow(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(ApprovalWorkflowEntity)
        .createQueryBuilder('approvalWorkflow')
        .where('approvalWorkflow.id = :id', { id: reorderedWorflow.id })
        .select([
          'approvalWorkflow.id as id',
          'approvalWorkflow.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Approval WorkFlow with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(ApprovalWorkflowEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(ApprovalWorkflowEntity)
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
          .update(ApprovalWorkflowEntity)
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
        .update(ApprovalWorkflowEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Approval WorkFlow',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Approval WorkFlow`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to re order Approval WorkFlow :  ${error.message}`,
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
      const approvalWorkflowRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ApprovalWorkflowEntity,
      );
      const result = await approvalWorkflowRepository.update(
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

  async getApproverTypes(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(ApproverType),
      };
    } catch (error) {
      logError('Error retreiving User Level Roles', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive User Level Roles',
      );
    }
  }
}
