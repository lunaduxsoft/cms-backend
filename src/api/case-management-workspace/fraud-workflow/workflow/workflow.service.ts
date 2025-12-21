import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CreateWorkflowDto } from './dto/create-workflow.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { WorkflowEntity } from './entities/workflow.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { UpdateWorkflowDto } from './dto/update-workflow.dto';
import { Uuid } from 'src/common/types/common.type';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { WorkflowListDto } from './dto/workflow-list.dto';
import { WorkflowDto } from './dto/workflow.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class WorkflowService {
  private readonly logger = new Logger(WorkflowService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createWorkflow(
    tenantConnection: DataSource,
    createData: CreateWorkflowDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const workflowRepository =
        queryRunner.manager.getRepository(WorkflowEntity);

      const workFlowResult = await workflowRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      await queryRunner.commitTransaction();

      return {
        message: 'WorkFlow created successfully',
        data: { id: workFlowResult.identifiers[0].id },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error creating new WorkFlow', this.logger, error);
      if (error.code === '23505') {
        const message = error.detail.includes('name')
          ? 'WorkFlow with this name already exists'
          : 'WorkFlow with this sequence number already exists';

        throw new ConflictException(message);
      }

      throw new InternalServerErrorException('Failed to create new WorkFlow');
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<WorkflowListDto>> {
    try {
      const workflowRepository = await this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowEntity,
      );
      const query = workflowRepository
        .createQueryBuilder('workflow')
        .select([
          'workflow.id',
          'workflow.name',
          'workflow.description',
          'workflow.is_active',
          'workflow.sequence_order',
          'workflow.created_at',
        ])
        .orderBy('workflow.is_active', 'DESC')
        .addOrderBy('workflow.sequence_order', 'ASC');

      if (queryParam.q) {
        query.andWhere('workflow.name ILIKE :q', { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<WorkflowEntity>(
        query,
        queryParam,
        'workflow',
        { skipCount: false, takeAll: false },
      );
      return new OffsetPaginatedDto(
        plainToInstance(WorkflowListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching Workflows', error);
      throw new InternalServerErrorException('Failed to retrieve Workflows');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowEntity,
      );

      const workflow = await workflowRepository
        .createQueryBuilder('workflow')
        .leftJoinAndSelect('workflow.workflow_rules', 'rules')
        .leftJoinAndSelect(
          'workflow.workflow_group_level',
          'workflow_group_level',
        )
        .leftJoinAndSelect('workflow_group_level.group', 'group')
        .leftJoinAndSelect('workflow.created', 'created')
        .leftJoinAndSelect('workflow.updated', 'updated')
        .leftJoinAndSelect(
          'workflow_group_level.created',
          'workflowGroups_created',
        )
        .leftJoinAndSelect(
          'workflow_group_level.updated',
          'workfloGroups_updated',
        )
        .where('workflow.id = :id', { id })
        .select([
          'workflow',
          'rules',
          'workflow_group_level',
          'group.id',
          'group.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
          'workflowGroups_created.first_name',
          'workflowGroups_created.middle_name',
          'workflowGroups_created.last_name',
          'workfloGroups_updated.first_name',
          'workfloGroups_updated.middle_name',
          'workfloGroups_updated.last_name',
        ])
        .getOne();

      if (!workflow) throw new NotFoundException('Workflow does not exist');
      return {
        data: plainToInstance(WorkflowDto, workflow, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error retrieving Workflow ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve Workflow');
    }
  }

  async updateWorkflow(
    tenantConnection: DataSource,
    workflowId: Uuid,
    updateData: UpdateWorkflowDto,
    user: MinimalUserDto,
  ) {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const workflowRepository =
        queryRunner.manager.getRepository(WorkflowEntity);

      await workflowRepository.update(workflowId, {
        ...updateData,
        updated: { id: user.id },
      });

      await queryRunner.commitTransaction();

      return {
        message: 'WorkFlow updated successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error updating new WorkFlow', this.logger, error);
      throw new InternalServerErrorException('Failed to update WorkFlow');
    } finally {
      await queryRunner.release();
    }
  }

  async reorderWorkflows(
    tenantConnection: DataSource,
    reorderedWorflow: CommonReorderDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentRecord = await queryRunner.manager
        .getRepository(WorkflowEntity)
        .createQueryBuilder('workflow')
        .where('workflow.id = :id', { id: reorderedWorflow.id })
        .select([
          'workflow.id as id',
          'workflow.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentRecord)
        throw new BadRequestException(
          `Workflow with ID ${reorderedWorflow.id} does not exists`,
        );

      const currentOrder = currentRecord.sequence_order;
      const newOrder = reorderedWorflow.sequence_order;

      // pratham - Temporarily set to an out-of-range value to avoid unique constraint collision
      await queryRunner.manager
        .createQueryBuilder()
        .update(WorkflowEntity)
        .set({ sequence_order: -9999 }) // neutral value
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      //Update sequence_order
      if (newOrder > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(WorkflowEntity)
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
          .update(WorkflowEntity)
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
        .update(WorkflowEntity)
        .set({
          sequence_order: reorderedWorflow.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedWorflow.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Workflow successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Workflow`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to re order Workflow :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowEntity,
      );
      const result = await workflowRepository.update(
        { id: In(updateIDs.ids) },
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
      this.logger.error(`Error toggling status for IDs ${updateIDs}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }
}
