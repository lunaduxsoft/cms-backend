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
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { CreateCaseSubStatusDto } from './dto/create-case-sub-status.dto';
import { CaseSubStatusEntity } from './entities/case-sub-status.entity';
import { CaseSubStatusListDto } from './dto/case-sub-status-list.dto';
import { CaseSubStatusDto } from './dto/case-sub-status.dto';
import { UpdateCaseSubStatusDto } from './dto/update-case-sub-status.dto';
import { CaseSubStatusOptionsDto } from './dto/case-sub-status-options.dto';

@Injectable()
export class CaseSubStatusService {
  private readonly logger = new Logger(CaseSubStatusService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateCaseSubStatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );

      await statusRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Sub Status Created Successfully',
      };
    } catch (error) {
      logError('Error Creating New Sub Status', this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Sub Status with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Sub Status');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseSubStatusListDto>> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );
      const query = await statusRepository
        .createQueryBuilder('sub_status')
        .leftJoinAndSelect('sub_status.case_status', 'case_status')
        .select([
          'sub_status.id',
          'sub_status.name',
          'sub_status.description',
          'sub_status.tat_days',
          'sub_status.is_active',
          'sub_status.created_at',
          'case_status.name',
        ])
        .orderBy('sub_status.is_active', 'DESC')
        .addOrderBy('sub_status.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'sub_status.name',
          'sub_status.description',
          'sub_status.reference_id',
          'case_status.name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<CaseSubStatusEntity>(
          query,
          queryParam,
          'sub_status',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(CaseSubStatusListDto, list, {
          excludeExtraneousValues: true,
        }),
        metaDto,
      );
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getSubStatusDropdownForCaseStatus(
    tenantConnection: DataSource,
    caseStatusId: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );

      const query = await statusRepository
        .createQueryBuilder('sub_status')
        .select(['sub_status.id', 'sub_status.name', 'sub_status.tat_days'])
        .where('sub_status.case_status_id = :caseStatusId', { caseStatusId })
        .andWhere('sub_status.is_active = true')
        .orderBy('sub_status.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(CaseSubStatusOptionsDto, query, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError('Error fetching records', this.logger, error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getSubStatusDropdown(
    tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );

      const query = await statusRepository
        .createQueryBuilder('sub_status')
        .select(['sub_status.id', 'sub_status.name'])
        .where('sub_status.is_active = true')
        .orderBy('sub_status.created_at', 'DESC')
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query, {
          excludeExtraneousValues: true,
        }),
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
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );
      const statusExists = await statusRepository
        .createQueryBuilder('sub_status')
        .leftJoinAndSelect('sub_status.case_status', 'case_status')
        .leftJoinAndSelect('sub_status.created', 'created')
        .leftJoinAndSelect('sub_status.updated', 'updated')
        .select([
          'sub_status',
          'case_status.id',
          'case_status.name',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('sub_status.id = :id', { id })
        .getOne();

      if (!statusExists) {
        throw new NotFoundException('Sub Status does not exist');
      }
      return {
        data: plainToInstance(CaseSubStatusDto, statusExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(`Error Fetching Sub Status with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive status');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateCaseSubStatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );
      const result = await statusRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Sub Status does not exist');
      }
      return {
        message: 'Sub Status Updated Successfully',
      };
    } catch (error) {
      logError(`Error Updating Sub Status with ID ${id}`, this.logger, error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Sub Status with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );
      const result = await statusRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Sub Status updated successfully' };
    } catch (error) {
      logError(`Error Updating with ID ${updateIDs}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update Sub Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,

    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseSubStatusEntity,
      );
      const result = await statusRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Sub Status does not exist or already deleted',
        );
      }
      return { message: 'Sub Status deleted successfully' };
    } catch (error) {
      logError(`Error Deleting Sub Status with ID ${id}`, this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Soft Delete Sub Status');
    }
  }
}
