import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { DataSource } from 'typeorm';
import { WorkflowGroupConfigDto } from '../dto/workflow-group-config.dto';
import { WorkflowGroupLevelEntity } from '../entities/workflow-group-level.entity';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';

@Injectable()
export class WorkflowGroupLevelConfigService {
  private readonly logger = new Logger(WorkflowGroupLevelConfigService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async getGroupLevelConfig(
    tenantConnection: DataSource,
    groupLevelId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowGroupLevelEntity,
      );

      const groupConfig = await workflowGroupsRepository.findOne({
        where: { id: groupLevelId },
        select: ['config'],
      });

      return {
        data: plainToInstance(WorkflowGroupConfigDto, groupConfig.config, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error fetching Group Level Config`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to fetch Group Level Config`,
      );
    }
  }

  async manageGroupLevelConfig(
    tenantConnection: DataSource,
    configData: WorkflowGroupConfigDto,
    groupLevelId: Uuid,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const workflowGroupsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        WorkflowGroupLevelEntity,
      );

      const groupResult = await workflowGroupsRepository.update(groupLevelId, {
        config: configData,
        updated: { id: user.id },
      });

      if (groupResult.affected === 0) {
        throw new NotFoundException('Group Level not found');
      }

      return {
        message: 'Group Level Config updated',
      };
    } catch (error) {
      logError(`Error updating Group Level Config`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            `Failed to update Group Level Config`,
          );
    }
  }
}
