import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { HolidayListEntity } from './entity/holiday-list.entity';
import { HolidayListDto } from './dto/holiday-list.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';

@Injectable()
export class HolidayListService {
  private readonly logger = new Logger(HolidayListService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateHolidayDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );

      await holidayListRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Holiday Created Successfully',
      };
    } catch (error) {
      logError('Error Creating New Holiday', this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Holiday with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Holiday');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<HolidayListDto>> {
    try {
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );
      const query = await holidayListRepository
        .createQueryBuilder('holidayList')
        .select([
          'holidayList.id',
          'holidayList.name',
          'holidayList.date',
          'holidayList.reference_id',
          'holidayList.is_active',
        ])
        .orderBy('holidayList.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'holidayList.name',
          'holidayList.date',
          'holidayList.reference_id',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<HolidayListEntity>(
          query,
          queryParam,
          'holidayList',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(HolidayListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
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
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );
      const holidayExists = await holidayListRepository
        .createQueryBuilder('holidayList')
        .leftJoinAndSelect('holidayList.created', 'created')
        .leftJoinAndSelect('holidayList.updated', 'updated')
        .select([
          'holidayList',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('holidayList.id = :id', { id })
        .getOne();

      if (!holidayExists) {
        throw new NotFoundException('Holiday does not exist');
      }
      return {
        data: plainToInstance(HolidayListDto, holidayExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error Fetching Holiday with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Holiday');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateHolidayDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );
      const result = await holidayListRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Holiday does not exist');
      }
      return {
        message: 'Holiday Updated Successfully',
      };
    } catch (error) {
      logError(`Error Updating Holiday with ID ${id}`, this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Holiday with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Holiday');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );
      const result = await holidayListRepository.update(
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
      logError(`Error Updating with ID ${updateIDs}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }

  async delete(
    tenantConnection: DataSource,

    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const holidayListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        HolidayListEntity,
      );
      const result = await holidayListRepository.delete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Holiday does not exist or already deleted',
        );
      }
      return { message: 'Holiday deleted successfully' };
    } catch (error) {
      logError(`Error deleting Holiday with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to delete Holiday');
    }
  }
}
