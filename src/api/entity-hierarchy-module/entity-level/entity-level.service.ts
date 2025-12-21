import {
  Injectable,
  ConflictException,
  Logger,
  InternalServerErrorException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { plainToInstance } from 'class-transformer';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EntityLevelEntity } from './entities/entity-level.entity';
import { EntityLevelListDto } from './dto/entity-level-list';
import { CreateEntityLevelDto } from './dto/create-entity-level.dto';
import { UpdateEntityLevelDto } from './dto/update-entity-level.dto';

@Injectable()
export class EntityLevelService {
  private readonly logger = new Logger(EntityLevelService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    manageEntityLevel: (CreateEntityLevelDto | UpdateEntityLevelDto)[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const entityLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityLevelEntity,
      );

      const entityLevelPromises = manageEntityLevel.map(async (entityLevel) => {
        if ('id' in entityLevel && entityLevel.id) {
          return entityLevelRepository.update(entityLevel.id, {
            ...entityLevel,
            updated: { id: user.id },
          });
        } else {
          return entityLevelRepository.insert({
            ...entityLevel,
            created: { id: user.id },
          });
        }
      });

      await Promise.all(entityLevelPromises);

      return {
        message: 'Entity Level Set Successfully',
      };
    } catch (error) {
      logError('Error setting Entity Level', this.logger, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Entity Level with same name already exists',
        );
      }
      throw new InternalServerErrorException('Failed to set Entity Level');
    }
  }

  async getAll(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const entityLevelRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityLevelEntity,
      );
      const query = await entityLevelRepository
        .createQueryBuilder('entity_level')
        .select([
          'entity_level.id',
          'entity_level.reference_id',
          'entity_level.name',
          'entity_level.level_hierarchy',
          'entity_level.is_active',
          'entity_level.created_at',
          'entity_level.updated_at',
        ])
        .orderBy('entity_level.level_hierarchy', 'ASC')
        .getMany();

      return {
        data: plainToInstance(EntityLevelListDto, query, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error Fetching Entity Levels', error);
      throw new InternalServerErrorException(
        'Failed to Retrieve Entity Levels',
      );
    }
  }
}
