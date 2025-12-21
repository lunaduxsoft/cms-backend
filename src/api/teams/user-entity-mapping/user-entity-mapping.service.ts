import {
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { DataSource } from 'typeorm';
import { CreateUserEntityMappingDto } from './dto/create-user-entity-mapping.dto';
import { Uuid } from 'src/common/types/common.type';
import { UserEntityMappingEntity } from './entities/user-entity-mapping.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { UserEntityMappingList } from './dto/user-entity-mapping-list.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import { UserEntityMappingGroupEntity } from './entities/user-entity-mapping-group.entity';
import { UserEntityMappingFilterDto } from './dto/user-entity-mapping-filter.dto';
import { UserEntity } from '../users/entities/user.entity';

@Injectable()
export class UserEntityMappingService {
  private readonly logger = new Logger(UserEntityMappingService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateUserEntityMappingDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const userEntityMappingGroupRepository =
        queryRunner.manager.getRepository(UserEntityMappingGroupEntity);

      const userEntityMappingRepository = queryRunner.manager.getRepository(
        UserEntityMappingEntity,
      );

      const mappingGroupResult = await userEntityMappingGroupRepository.insert({
        user_id: createData.user_id,
      });

      const entityMappings = createData.entity_mapping.map(
        (entity_mapping) => ({
          user_entity_mapping_group_id: mappingGroupResult.identifiers[0].id,
          level_hierarchy_id: entity_mapping.level_hierarchy_id,
          entity_id: entity_mapping.entity_id,
          created: { id: user.id },
        }),
      );

      await userEntityMappingRepository.insert(entityMappings);
      await queryRunner.commitTransaction();

      return {
        message: 'User Entity Mapping set successfully',
      };
    } catch (error) {
      logError('Error while setting User Entity Mapping', this.logger, error);
      await queryRunner.rollbackTransaction();

      throw new InternalServerErrorException(
        'Failed to set User Entity Mapping',
      );
    } finally {
      await queryRunner.release();
    }
  }

  async getAllUserEntityMapping(
    tenantConnection: DataSource,
    userId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<UserEntityMappingList>> {
    try {
      const userEntityMappingGroupRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          UserEntityMappingGroupEntity,
        );

      const query = await userEntityMappingGroupRepository
        .createQueryBuilder('userEntityMappingGroup')
        .leftJoinAndSelect(
          'userEntityMappingGroup.user_entity_mapping',
          'user_entity_mapping',
        )
        .leftJoinAndSelect(
          'user_entity_mapping.level_hierarchy',
          'level_hierarchy',
        )
        .leftJoinAndSelect('user_entity_mapping.entity', 'entity')
        .leftJoinAndSelect('userEntityMappingGroup.created', 'created')
        .select([
          'userEntityMappingGroup.id',
          'userEntityMappingGroup.created_at',
          'user_entity_mapping.id',
          'user_entity_mapping.level_hierarchy_id',
          'level_hierarchy.name',
          'entity.id',
          'entity.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('userEntityMappingGroup.user_id = :userId', { userId })
        .orderBy('userEntityMappingGroup.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['level_hierarchy.name', 'entity.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<UserEntityMappingGroupEntity>(
          query,
          queryParam,
          'userEntityMappingGroup',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(UserEntityMappingList, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error while fetching User Entity Mapping', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch User Entity Mapping',
      );
    }
  }

  async getUserEntityMapping(tenantConnection: DataSource, userId: Uuid) {
    const userEntityMappingGroupRepository =
      this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntityMappingGroupEntity,
      );

    const userEntityMappingGroups = await userEntityMappingGroupRepository
      .createQueryBuilder('userEntityMappingGroup')
      .leftJoinAndSelect(
        'userEntityMappingGroup.user_entity_mapping',
        'user_entity_mapping',
      )
      .select([
        'userEntityMappingGroup.id',
        'user_entity_mapping.level_hierarchy_id',
        'user_entity_mapping.entity_id',
      ])
      .where('userEntityMappingGroup.user_id = :userId', { userId })
      .getMany();

    return userEntityMappingGroups;
  }

  async deleteUserEntityMapping(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const userEntityMappingGroupRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          UserEntityMappingGroupEntity,
        );

      const result = await userEntityMappingGroupRepository.delete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Default Cta does not exist or already deleted',
        );
      }

      return {
        message: 'User Entity Mapping deleted successfully',
      };
    } catch (error) {
      logError('Error while deleteing User Entity Mapping', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete User Entity Mapping',
          );
    }
  }

  async filterUsersByEntityMappings(
    tenantConnection: DataSource,
    filters: UserEntityMappingFilterDto[],
  ): Promise<CommonResponseDto> {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );

      const qb = userRepository
        .createQueryBuilder('user')
        .innerJoin(
          'user.user_entity_mapping_group',
          'user_entity_mapping_group',
        )
        .innerJoin(
          'user_entity_mapping_group.user_entity_mapping',
          'user_entity_mapping',
        )
        .select([
          'user.id',
          'user.first_name',
          'user.middle_name',
          'user.last_name',
          'user.email_id',
        ]);

      //tuple list
      const tupleSql = filters
        .map((_, idx) => `(:lh_${idx}, :eid_${idx})`)
        .join(', ');

      qb.where(
        `(user_entity_mapping.level_hierarchy_id, user_entity_mapping.entity_id) IN (${tupleSql})`,
      );

      filters.forEach((f, idx) => {
        qb.setParameter(`lh_${idx}`, f.level_hierarchy_id);
        qb.setParameter(`eid_${idx}`, f.entity_id);
      });

      // filters.forEach((filter, index) => {
      //   qb.orWhere(
      //     `(user_entity_mapping.level_hierarchy_id = :lh_${index} AND user_entity_mapping.entity_id = :eid_${index})`,
      //     {
      //       [`lh_${index}`]: filter.level_hierarchy_id,
      //       [`eid_${index}`]: filter.entity_id,
      //     },
      //   );
      // });

      qb.groupBy('user.id').having(
        `COUNT(DISTINCT user_entity_mapping.id) >= :requiredCount`,
        {
          requiredCount: filters.length,
        },
      );

      const filteredUsers = await qb.getMany();

      return {
        data: plainToInstance(MinimalUserDto, filteredUsers, {
          excludeExtraneousValues: false,
        }),
      };
    } catch (error) {
      logError('Error while fetching Entity Mapped Users', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to fetch Entity Mapped Users',
      );
    }
  }
}
