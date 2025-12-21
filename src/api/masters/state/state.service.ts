import { DataSource, In } from 'typeorm';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { StateEntity } from './entities/state.entity';
import { CreateStateDto } from './dto/create-state.dto';
import { StateListDto } from './dto/state-list.dto';
import { UpdateStateDto } from './dto/update-state.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { StateDto } from './dto/state.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class StateService {
  private readonly logger = new Logger(StateService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateStateDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      await stateRepository.insert({
        ...createData,
        country: { id: createData.country_id },
        created: { id: user.id },
      });

      return {
        message: 'State Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New State', error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('State with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create State');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<StateListDto>> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const query = await stateRepository
        .createQueryBuilder('state')
        .select([
          'state.id',
          'state.name',
          'state.state_code',
          'state.reference_id',
          'state.is_active',
        ])
        .orderBy('state.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'state_code', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `state.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<StateEntity>(
        query,
        queryParam,
        'state',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(StateListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const query = await stateRepository
        .createQueryBuilder('state')
        .select(['state.id', 'state.name'])
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const stateExists = await stateRepository
        .createQueryBuilder('state')
        .leftJoinAndSelect('state.created', 'created')
        .leftJoinAndSelect('state.updated', 'updated')
        .select([
          'state',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('state.id = :id', { id })
        .getOne();

      if (!stateExists) {
        throw new NotFoundException('State does not exist');
      }
      return {
        data: plainToInstance(StateDto, stateExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching State with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Retrieve State');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateStateDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const result = await stateRepository.update(id, {
        country: { id: updateData.country_id },
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('State does not exist');
      }
      return {
        message: 'State Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating State with ID ${id}`, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('State with this name already exists');
      }
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Update State');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const result = await stateRepository.update(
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
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Update Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const stateRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        StateEntity,
      );

      const result = await stateRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('State does not exist or already deleted');
      }
      return { message: 'State deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting State with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Soft Delete State');
    }
  }
}
