import {
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { plainToInstance } from 'class-transformer';
import { ManageUserUpdateCaseConfigDto } from '../dto/manage-user-update-case-config.dto';
import { WorkflowUserUpdateCaseConfigEntity } from '../entities/workflow-user-update-case-config.entity';
import { UserUpdateCaseConfigDto } from '../dto/user-update-case-config.dto';
import { validateUserUpdateCaseConfig } from '../validators/validate-user-update-case-config.validator';

@Injectable()
export class WorkflowUserUpdateCaseConfigService {
  private readonly logger = new Logger(
    WorkflowUserUpdateCaseConfigService.name,
  );

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async manageWorkflowUserUpdateCaseConfig(
    tenantConnection: DataSource,
    manageUserCaseUpdateConfig: ManageUserUpdateCaseConfigDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const { user_update_case_config, ...restUserUpdateConfigData } =
        manageUserCaseUpdateConfig;

      await validateUserUpdateCaseConfig(
        manageUserCaseUpdateConfig.user_update_case_config,
      );

      const userUpdateCaseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowUserUpdateCaseConfigEntity,
      );

      const userCaseUpdate = manageUserCaseUpdateConfig.user_update_case_config;
      if ('id' in userCaseUpdate) {
        userUpdateCaseRepository.update(userCaseUpdate.id, {
          ...userCaseUpdate,
          updated: { id: user.id },
        });
      } else {
        userUpdateCaseRepository.insert({
          ...userCaseUpdate,
          workflow_group_id: manageUserCaseUpdateConfig.workflow_group_id,
          created: { id: user.id },
        });
      }

      return { message: 'User Level Case Update Config set' };
    } catch (error) {
      logError(
        'Error setting workflow user level case update config',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to set workflow user level case update config',
      );
    }
  }

  async getUserLevelCaseUpdateConfig(
    tenantConnection: DataSource,
    workflowUserCaseUpdateId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userUpdateCaseRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowUserUpdateCaseConfigEntity,
      );

      const userLevelCaseUpdateConfig = await userUpdateCaseRepository
        .createQueryBuilder('workflowUserCaseUpdateConfig')
        .leftJoinAndSelect('workflowUserCaseUpdateConfig.created', 'created')
        .leftJoinAndSelect('workflowUserCaseUpdateConfig.updated', 'updated')
        .select([
          'workflowUserCaseUpdateConfig',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('workflowUserCaseUpdateConfig.id = :id', {
          id: workflowUserCaseUpdateId,
        })
        .getMany();

      return {
        data: plainToInstance(
          UserUpdateCaseConfigDto,
          userLevelCaseUpdateConfig,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        'Error fetching Workflow User Level Case Update Config',
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve Workflow User Level Case Update Config',
      );
    }
  }
}
