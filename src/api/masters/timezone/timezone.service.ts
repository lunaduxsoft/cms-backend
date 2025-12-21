import { DataSource, In } from 'typeorm';
import { TimezoneEntity } from './entities/timezone.entity';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { TimezoneListDto } from './dto/timezone-list.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateTimezoneDto } from './dto/create-timezone.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { TimezoneDto } from './dto/timezone.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { UpdateTimezoneDto } from './dto/update-timezone.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class TimezoneService {
  private readonly logger = new Logger(TimezoneService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateTimezoneDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      await timezoneRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Timezone Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Timezone', error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Timezone with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Timezone');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TimezoneListDto>> {
    try {
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const query = await timezoneRepository
        .createQueryBuilder('timezone')
        .select([
          'timezone.id',
          'timezone.name',
          'timezone.offset',
          'timezone.region',
          'timezone.reference_id',
          'timezone.is_active',
        ])
        .orderBy('timezone.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'short_name', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `timezone.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<TimezoneEntity>(
        query,
        queryParam,
        'timezone',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(TimezoneListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getTimezoneDropdown(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const query = await timezoneRepository
        .createQueryBuilder('timezone')
        .select([
          'timezone.id',
          'timezone.name',
          'timezone.offset',
          'timezone.region',
        ])
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query),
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
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const timezoneExists = await timezoneRepository
        .createQueryBuilder('timezone')
        .leftJoinAndSelect('timezone.created', 'created')
        .leftJoinAndSelect('timezone.updated', 'updated')
        .select([
          'timezone',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('timezone.id = :id', { id })
        .getOne();

      if (!timezoneExists) {
        throw new NotFoundException('Timezone Not Found');
      }
      return {
        data: plainToInstance(TimezoneDto, timezoneExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Timezone with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Retrieve Timezone');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateTimezoneDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const result = await timezoneRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Timezone Not Found');
      }
      return {
        message: 'Timezone Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Timezone with ID ${id}`, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Timezone with this name already exists');
      }
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Update Timezone');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const result = await timezoneRepository.update(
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
      const timezoneRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TimezoneEntity,
      );

      const result = await timezoneRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Timezone Not Found or Already Deleted');
      }
      return { message: 'Timezone deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Timezone with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Soft Delete Timezone');
    }
  }
}
