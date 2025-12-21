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
import { CreateMasterListDto } from './dto/create-master-list.dto';
import { MasterListListDto } from './dto/master-list-list.dto';
import { MasterListEntity } from './entity/master-list.entity';
import { MasterListDto } from './dto/master-list.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdateMasterListDto } from './dto/update-master-list.dto';

@Injectable()
export class MasterListService {
  private readonly logger = new Logger(MasterListService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateMasterListDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );

      await masterListRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Master List Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Master List', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Master List with this name already exists',
        );
      }

      throw new InternalServerErrorException('Failed to Create Master List');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<MasterListListDto>> {
    try {
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );
      const query = await masterListRepository
        .createQueryBuilder('masterList')
        .select([
          'masterList.id',
          'masterList.name',
          'masterList.description',
          'masterList.product_type',
          'masterList.is_active',
        ])
        .orderBy('masterList.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `masterList.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<MasterListEntity>(
        query,
        queryParam,
        'masterList',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(MasterListListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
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
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );
      const masterListExists = await masterListRepository
        .createQueryBuilder('masterList')
        .leftJoinAndSelect('masterList.created', 'created')
        .leftJoinAndSelect('masterList.updated', 'updated')
        .select([
          'masterList',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('masterList.id = :id', { id })
        .getOne();

      if (!masterListExists) {
        throw new NotFoundException('Master List does not exist');
      }
      return {
        data: plainToInstance(MasterListDto, masterListExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Master List with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Master List');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateMasterListDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );
      const result = await masterListRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Master List does not exist');
      }
      return {
        message: 'Master List Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Master List with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Master List with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Master List');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );
      const result = await masterListRepository.update(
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
      const masterListRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        MasterListEntity,
      );
      const result = await masterListRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Master List does not exist or already deleted',
        );
      }
      return { message: 'Master List deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Master List with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete Master List');
    }
  }
}
