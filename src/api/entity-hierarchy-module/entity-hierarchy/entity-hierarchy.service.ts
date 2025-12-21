import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { CreateEntityDto } from './dto/create-entity.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { EntityHierarchyEntity } from './entities/entity-hierarchy.entity';
import { EntityListDto } from './dto/entity-list.dto';
import { EntityDto } from './dto/entity.dto';
import { UpdateEntityDto } from './dto/update-entity.dto';
import { MapEntityDto } from './dto/map-entity.dto';

@Injectable()
export class EntityHierarchyService {
  private readonly logger = new Logger(EntityHierarchyService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async mapEntity(
    tenantConnection: DataSource,
    mapEntity: MapEntityDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      await tenantConnection.transaction(async (manager) => {
        // first delete existing mappings
        // await manager
        //   .createQueryBuilder()
        //   .delete()
        //   .from('entity_hierarchy_mapping')
        //   .where('parent_id = :parentId', { parentId: mapEntity.parent_id })
        //   .execute();

        // insert new mappings
        await manager
          .createQueryBuilder()
          .insert()
          .into('entity_hierarchy_mapping')
          .values(
            mapEntity.child_ids.map((childId) => ({
              parent_id: mapEntity.parent_id,
              child_id: childId,
            })),
          )
          .execute();
      });

      return {
        message: 'Entity Mapped Successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error Mapping Entity with ID ${mapEntity.parent_id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to map Entity');
    }
  }

  async getMappedEntities(
    tenantConnection: DataSource,
    parent_id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      const query = await entityRepository
        .createQueryBuilder('entity')
        .leftJoinAndSelect('entity.child_entity', 'child_entity')
        .select([
          'entity.id',
          'child_entity.id',
          'child_entity.name',
          'child_entity.level_hierarchy_id',
        ])
        .where('entity.id = :id', { id: parent_id })
        .getOne();

      return {
        data: plainToInstance(MinimalObjectDto, query),
      };
    } catch (error) {
      logError('Error fetching mapped entities', this.logger, error);
      throw new InternalServerErrorException('Failed to fetch mapped entities');
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateEntityDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      await entityRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Entity Created Successfully',
      };
    } catch (error) {
      logError('Error Creating New Entity', this.logger, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Entity with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Entity');
    }
  }

  async getAllEntities(
    tenantConnection: DataSource,
    level_id: number,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EntityListDto>> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      const query = await entityRepository
        .createQueryBuilder('entity')
        .select([
          'entity.id',
          'entity.reference_id',
          'entity.name',
          'entity.is_active',
          'entity.level_hierarchy_id',
          'entity.created_at',
        ])
        .where('entity.level_hierarchy_id = :id', { id: level_id })
        .orderBy('entity.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['entity.name', 'entity.reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<EntityHierarchyEntity>(
          query,
          queryParam,
          'entity',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(EntityListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(
    tenantConnection: DataSource,
    level_id: number,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );

      const query = await entityRepository
        .createQueryBuilder('entity')
        .select([
          'entity.id',
          'entity.name',
          'entity.level_hierarchy_id',
          'entity.is_active',
        ])
        .where('entity.level_hierarchy_id = :id', { id: level_id })
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );
      const entityExists = await entityRepository
        .createQueryBuilder('entity')
        .leftJoinAndSelect('entity.created', 'created')
        .leftJoinAndSelect('entity.updated', 'updated')
        .select([
          'entity',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('entity.id = :id', { id })
        .getOne();

      if (!entityExists) {
        throw new NotFoundException('Entity does not exist');
      }
      return {
        data: plainToInstance(EntityDto, entityExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error Fetching Entity with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Entity');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateEntityDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );
      const result = await entityRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Entity does not exist');
      }
      return {
        message: 'Entity Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Entity with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Entity with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Entity');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );
      const result = await entityRepository.update(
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
      this.logger.error(`Error Updating with ID ${updateIDs}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const entityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        EntityHierarchyEntity,
      );
      const result = await entityRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Entity does not exist or already deleted');
      }
      return { message: 'Entity deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Entity with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete Entity');
    }
  }
}
