import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { WorkflowUserLevelEntity } from '../entities/workflow-user-level.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { ManageWorkflowUserLevelsDto } from '../dto/manage-workflow-user-level.dto';
import { plainToInstance } from 'class-transformer';
import { Uuid } from 'src/common/types/common.type';
import { WorkflowUserLevelDto } from '../dto/workflow-user-level.dto';
import { WorkflowUserLevelUtil } from './workflow-user-level-util.service';
import {
  UserLevelAssignedActor,
  UserLevelCta,
  UserLevelRole,
} from 'src/constants/enums/case-management/fraud-workflow.enums';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class WorkflowUserLevelService {
  private readonly logger = new Logger(WorkflowUserLevelService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly workflowUserLevelUtil: WorkflowUserLevelUtil,
  ) {}

  async manageUserLevels(
    tenantConnection: DataSource,
    userLevels: ManageWorkflowUserLevelsDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const workflowUserRepository = queryRunner.manager.getRepository(
        WorkflowUserLevelEntity,
      );
      let recordsToInsert = [];

      for (const userLevel of userLevels.user_levels) {
        const isUpdate = 'id' in userLevel;
        const previousUserLevel = userLevels.user_levels.find(
          (lvl) => lvl.sequence_order === userLevel.sequence_order - 1,
        );

        this.workflowUserLevelUtil.validateOnDemandLevel(
          userLevel,
          previousUserLevel,
        );

        const resolveUserIfNeeded = async (userLevel, previousUserLevel) => {
          if (!userLevel.user_id && userLevel.user_role) {
            return await this.workflowUserLevelUtil.resolveUserByRole(
              queryRunner.manager,
              userLevel.user_role,
              userLevels.workflow_group_id,
              previousUserLevel?.user_id ?? null,
            );
          }
          return userLevel.user_id ?? null;
        };

        let resolvedUserId = await resolveUserIfNeeded(
          userLevel,
          previousUserLevel,
        );

        const AssignedActor = userLevel.user_role
          ? UserLevelAssignedActor.ROLE
          : UserLevelAssignedActor.USER;

        const baseData: Partial<WorkflowUserLevelEntity> = {
          sequence_order: userLevel.sequence_order,
          set_cta_config: userLevel.set_cta_config,
          assigned_actor: AssignedActor,
          assigned_role: userLevel.user_role ?? null,
          user_id: resolvedUserId,
        };

        if (isUpdate) {
          await workflowUserRepository.update(
            { id: userLevel.id },
            {
              ...baseData,
              user_id: !userLevel.user_role ? userLevel.user_id : null,
              isEnabled: userLevel.isEnabled ?? false,
              updated: { id: user.id },
            },
          );
        } else {
          recordsToInsert.push({
            ...baseData,
            workflow_group: { id: userLevels.workflow_group_id },
            created: { id: user.id },
          });
        }
      }
      if (recordsToInsert.length) {
        await workflowUserRepository.insert(recordsToInsert);
      }
      await queryRunner.commitTransaction();
      return {
        message: 'Successfully set workflow users for this group',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error setting WorkFlow Users', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to set WorkFlow Users');
    } finally {
      await queryRunner.release();
    }
  }

  async getUserLevels(
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowUserRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowUserLevelEntity,
      );

      const userLevels = await workflowUserRepository
        .createQueryBuilder('workflowUser')
        .leftJoinAndSelect('workflowUser.assigned_user', 'assigned_user')
        .leftJoinAndSelect(
          'workflowUser.workflow_user_update_case_config',
          'workflow_user_update_case_config',
        )
        .leftJoinAndSelect('workflowUser.created', 'created')
        .leftJoinAndSelect('workflowUser.updated', 'updated')
        .select([
          'workflowUser',
          'assigned_user.id',
          'assigned_user.first_name',
          'assigned_user.middle_name',
          'assigned_user.last_name',
          'workflow_user_update_case_config.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowUser.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflowUser.sequence_order', 'ASC')
        .getMany();

      return {
        data: plainToInstance(WorkflowUserLevelDto, userLevels, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Workflow User Levels', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow User Levels',
      );
    }
  }

  async deleteUserLevel(
    tenantConnection: DataSource,
    userLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      //Get the sequence_order of the field to be deleted
      const userLevelToDelete = await queryRunner.manager
        .getRepository(WorkflowUserLevelEntity)
        .createQueryBuilder('workflowUserLevel')
        .where('workflowUserLevel.id = :userLevelId', { userLevelId })
        .select([
          'workflowUserLevel.id',
          'workflowUserLevel.workflow_group_id',
          'workflowUserLevel.sequence_order as sequence_order',
        ])
        .getRawOne();

      if (!userLevelToDelete)
        throw new NotFoundException(
          `User Level with ID ${userLevelToDelete} does not exists`,
        );

      const orderToDelete = userLevelToDelete.sequence_order;

      // Delete the field
      await queryRunner.manager
        .createQueryBuilder()
        .delete()
        .from(WorkflowUserLevelEntity)
        .where('id = :userLevelId', { userLevelId })
        .execute();

      // Reorder the fields after deletion
      await queryRunner.manager
        .createQueryBuilder()
        .update(WorkflowUserLevelEntity)
        .set({ sequence_order: () => `"sequence_order" - 1` })
        .where(
          'workflow_group_id = :workflowGroupId AND sequence_order > :orderToDelete',
          {
            workflowGroupId: userLevelToDelete.workflow_group_id,
            orderToDelete,
          },
        )
        .execute();

      await queryRunner.commitTransaction();

      return {
        message: 'User Level Deleted Successfully',
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(`Error deleting User Level`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to delete User Level :  ${error.message}`,
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getUserLevelCount(
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowUserRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowUserLevelEntity,
      );

      const userLevels = await workflowUserRepository
        .createQueryBuilder('workflowUser')
        .select([
          'workflowUser.id',
          'workflowUser.sequence_order',
          'workflowUser.workflow_group_id',
        ])

        .where('workflowUser.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflowUser.sequence_order', 'ASC')
        .getMany();

      return {
        data: plainToInstance(WorkflowUserLevelDto, userLevels, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Workflow User Level Count', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow User Level Count',
      );
    }
  }

  async getUserCta(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(UserLevelCta),
      };
    } catch (error) {
      logError('Error retrieving User CTAs', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve User CTAs');
    }
  }

  async getUserLevelRoles(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(UserLevelRole),
      };
    } catch (error) {
      logError('Error retreiving User Level Roles', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to retreive User Level Roles',
      );
    }
  }
}
