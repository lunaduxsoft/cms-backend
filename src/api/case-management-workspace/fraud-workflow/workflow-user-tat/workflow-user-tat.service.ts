import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { WorkflowUserLevelTatEntity } from './entities/workflow-user-tat.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { ManageWorkflowUserTatDto } from './dto/manage-workflow-user-tat.dto';
import { WorkflowUserTatDto } from './dto/workflow-user-tat.dto';

@Injectable()
export class WorkflowUserLevelTatService {
  private readonly logger = new Logger(WorkflowUserLevelTatService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async manageWorkFlowUserTat(
    tenantConnection: DataSource,
    manageUserLevelTat: ManageWorkflowUserTatDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const userTatRepository = queryRunner.manager.getRepository(
        WorkflowUserLevelTatEntity,
      );

      const tasks = manageUserLevelTat.user_level_tat.map((userLevelTat) => {
        if ('id' in userLevelTat) {
          return userTatRepository.update(userLevelTat.id, {
            ...userLevelTat,
            updated: { id: user.id },
          });
        } else {
          return userTatRepository.insert({
            ...userLevelTat,
            workflow_group_id: manageUserLevelTat.workflow_group_id,
            created: { id: user.id },
          });
        }
      });
      await Promise.all(tasks);

      await queryRunner.commitTransaction();

      return { message: 'User TAT set successfully' };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError('Error setting WorkFlow User TAT', this.logger, error);
      throw new InternalServerErrorException('Failed to set WorkFlow User TAT');
    } finally {
      await queryRunner.release();
    }
  }

  async getUserLevelTat(
    tenantConnection: DataSource,
    workflowGroupId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userTatRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowUserLevelTatEntity,
      );

      const userLevelTat = await userTatRepository
        .createQueryBuilder('workflowUserTat')
        .leftJoinAndSelect(
          'workflowUserTat.workflow_user_level',
          'workflow_user_level',
        )
        .leftJoinAndSelect('workflowUserTat.created', 'created')
        .leftJoinAndSelect('workflowUserTat.updated', 'updated')
        .select([
          'workflow_user_level.id',
          'workflow_user_level.sequence_order',
          'workflowUserTat',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowUserTat.workflow_group_id = :id', {
          id: workflowGroupId,
        })
        .orderBy('workflow_user_level.sequence_order', 'ASC')
        .getMany();

      return {
        data: plainToInstance(WorkflowUserTatDto, userLevelTat, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching Workflow User Level Tat', error);
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow User Level Tat',
      );
    }
  }
}
