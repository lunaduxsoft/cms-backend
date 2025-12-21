import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowGroupLevelEntity } from '../entities/workflow-group-level.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ReorderWorkflowGroupDto } from '../dto/reorder-workflow-groups.dto';
import { CreateWorkflowGroupDto } from '../dto/create-workflow-groups.dto';
import { plainToInstance } from 'class-transformer';
import { WorkflowGroupLevelListDto } from '../dto/workflow-group-list.dto';
import { WorkflowGroupConfigDto } from '../dto/workflow-group-config.dto';

@Injectable()
export class WorkflowGroupLevelService {
  private readonly logger = new Logger(WorkflowGroupLevelService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createGroupLevel(
    tenantConnection: DataSource,
    workflowGroup: CreateWorkflowGroupDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const workflowId: Uuid = workflowGroup.workflow_id;

    const workflowGroupsRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      WorkflowGroupLevelEntity,
    );

    const sortedGroups = [...workflowGroup.workflow_groups].sort(
      (a, b) => a.sequence_order - b.sequence_order,
    );

    try {
      for (const group of sortedGroups) {
        await tenantConnection
          .createQueryBuilder()
          .update(WorkflowGroupLevelEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where('workflow_id = :workflowId AND sequence_order >= :newOrder', {
            workflowId,
            newOrder: group.sequence_order,
          })
          .execute();

        await workflowGroupsRepository.insert({
          sequence_order: group.sequence_order,
          workflow: { id: workflowId },
          group: { id: group.group_id },
          created: { id: user.id },
        });
      }

      const workflow = await workflowGroupsRepository
        .createQueryBuilder('workflow_group_level')
        .leftJoinAndSelect('workflow_group_level.workflow', 'workflow')
        .leftJoinAndSelect('workflow_group_level.group', 'group')
        .where('workflow_group_level.workflow_id = :id', { id: workflowId })
        .select([
          'workflow.id',
          'workflow_group_level.id',
          'workflow_group_level.sequence_order',
          'group.id',
          'group.name',
        ])
        .getMany();

      return {
        message: 'Group Level added to workflow successfully',
        data: plainToInstance(WorkflowGroupLevelListDto, workflow, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error adding Group Level`, this.logger, error);
      if (error.code === '23505') {
        throw new ConflictException(
          'WorkFlow Group Level with same sequence order already exists',
        );
      }

      throw new InternalServerErrorException(
        `Failed to add Group Level :  ${error.message}`,
      );
    }
  }

  async reorderGroups(
    tenantConnection: DataSource,
    reorderedGroup: ReorderWorkflowGroupDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const currentGroup = await queryRunner.manager
        .getRepository(WorkflowGroupLevelEntity)
        .createQueryBuilder('workflowGroup')
        .leftJoinAndSelect('workflowGroup.workflow', 'workflow')
        .where('workflowGroup.id = :id', { id: reorderedGroup.id })
        .select([
          'workflow.id AS workflow_id',
          'workflowGroup.id as id',
          'workflowGroup.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!currentGroup)
        throw new NotFoundException(
          `Group Level with ID ${reorderedGroup.id} does not exists`,
        );

      const currentOrder = currentGroup.sequence_order;
      // await queryRunner.manager
      //   .createQueryBuilder()
      //   .update(WorkflowGroupLevelEntity)
      //   .set({ sequence_order: -9999 }) // neutral value
      //   .where('id = :id', { id: reorderedGroup.id })
      //   .execute();

      //Update sequence_order
      if (reorderedGroup.sequence_order > currentOrder) {
        // Moving down: Decrement sequence_order
        await queryRunner.manager
          .createQueryBuilder()
          .update(WorkflowGroupLevelEntity)
          .set({ sequence_order: () => `"sequence_order" - 1` })
          .where(
            'workflow_id = :workflowId AND sequence_order > :currentOrder AND sequence_order <= :newOrder',
            {
              workflowId: currentGroup.workflow_id,
              currentOrder,
              newOrder: reorderedGroup.sequence_order,
            },
          )
          .execute();
      } else if (reorderedGroup.sequence_order < currentOrder) {
        // Moving up: Increment sequence_order for fields that are moved up

        const result = await queryRunner.manager
          .createQueryBuilder()
          .update(WorkflowGroupLevelEntity)
          .set({ sequence_order: () => `"sequence_order" + 1` })
          .where(
            'workflow_id = :workflowId AND sequence_order >= :newOrder AND sequence_order < :currentOrder',
            {
              workflowId: currentGroup.workflow_id,
              currentOrder,
              newOrder: reorderedGroup.sequence_order,
            },
          )
          .execute();

        if (result.affected === 0) {
          throw new NotFoundException('Failed to reorder group levels');
        }
      }

      //Set the new sequence_order
      await queryRunner.manager
        .createQueryBuilder()
        .update(WorkflowGroupLevelEntity)
        .set({
          sequence_order: reorderedGroup.sequence_order,
          updated: { id: user.id },
        })
        .where('id = :id', { id: reorderedGroup.id })
        .execute();

      await queryRunner.commitTransaction();
      return {
        message: 'Re Ordered Group Level successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error re ordering Group Level`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(`Failed to re order Group Level`);
    } finally {
      await queryRunner.release();
    }
  }

  async deleteGroupLevel(
    tenantConnection: DataSource,
    groupLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      //Get the sequence_order of the field to be deleted
      const groupToDelete = await queryRunner.manager
        .getRepository(WorkflowGroupLevelEntity)
        .createQueryBuilder('workflowGroup')
        .leftJoinAndSelect('workflowGroup.workflow', 'workflow')
        .where('workflowGroup.id = :groupLevelId', { groupLevelId })
        .select([
          'workflow.id as workflow_id',
          'workflowGroup.id as id',
          'workflowGroup.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!groupToDelete)
        throw new NotFoundException(
          `Group Level with ID ${groupLevelId} does not exists`,
        );

      const orderToDelete = groupToDelete.sequence_order;

      // Delete the field
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from(WorkflowGroupLevelEntity)
        .where('id = :groupLevelId', { groupLevelId })
        .execute();

      // Reorder the fields after deletion
      await queryRunner.manager
        .createQueryBuilder()
        .update(WorkflowGroupLevelEntity)
        .set({ sequence_order: () => `"sequence_order" - 1` })
        .where(
          'workflow_id = :workflowID AND sequence_order > :orderToDelete',
          {
            workflowID: groupToDelete.workflow_id,
            orderToDelete,
          },
        )
        .execute();

      await queryRunner.commitTransaction();

      return {
        message: 'Group Level Deleted Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error deleting Group Level`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to delete Group Level :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }
}
