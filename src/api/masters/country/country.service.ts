import { DataSource, In } from 'typeorm';
import { CountryEntity } from './entities/country.entity';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { CountryListDto } from './dto/country-list.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { plainToInstance } from 'class-transformer';
import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { CreateCountryDto } from './dto/create-country.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { CountryDto } from './dto/country.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { UpdateCountryDto } from './dto/update-country.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class CountryService {
  private readonly logger = new Logger(CountryService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateCountryDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      await countryRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Country Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Country', error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Country with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Country');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CountryListDto>> {
    try {
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const query = await countryRepository
        .createQueryBuilder('country')
        .select([
          'country.id',
          'country.name',
          'country.short_name',
          'country.country_code',
          'country.timezone',
          'country.utc_offset',
          'country.reference_id',
          'country.is_active',
        ])
        .orderBy('country.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'short_name', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `country.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<CountryEntity>(
        query,
        queryParam,
        'country',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(CountryListDto, list, {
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
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const query = await countryRepository
        .createQueryBuilder('country')
        .select(['country.id', 'country.name', 'country.country_code'])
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
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const countryExists = await countryRepository
        .createQueryBuilder('country')
        .leftJoinAndSelect('country.created', 'created')
        .leftJoinAndSelect('country.updated', 'updated')
        .select([
          'country',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('country.id = :id', { id })
        .getOne();

      if (!countryExists) {
        throw new NotFoundException('Country does not exist');
      }
      return {
        data: plainToInstance(CountryDto, countryExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Country with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Retrieve Country');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateCountryDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const result = await countryRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Country does not exist');
      }
      return {
        message: 'Country Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Country with ID ${id}`, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Country with this name already exists');
      }
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Update Country');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const result = await countryRepository.update(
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
      const countryRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CountryEntity,
      );

      const result = await countryRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Country does not exist or already deleted',
        );
      }
      return { message: 'Country deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Country with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Soft Delete Country');
    }
  }
}
