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
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormTypeEntity } from '../entities/form-type.entity';
import { CreateFormTypeDto } from '../dto/create-form-type.dto';
import { FormTypeListDto } from '../dto/form-type-list.dto';
import { UpdateFormTypeDto } from '../dto/update-form-type.dto';
import { FormTypeDto } from '../dto/form-type.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ProductKeyParamOptionsDto } from 'src/common/dto/product-key-query-options.dto.';

@Injectable()
export class FormTypeService {
  private readonly logger = new Logger(FormTypeService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateFormTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );

      await formTypeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Form Type created successfully',
      };
    } catch (error) {
      logError('Error Creating New Form Type', this.logger, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Form Type with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Form Type');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: ProductKeyParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormTypeListDto>> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );
      const query = await formTypeRepository
        .createQueryBuilder('formType')
        .select([
          'formType.id',
          'formType.product_key',
          'formType.name',
          'formType.description',
          'formType.reference_id',
          'formType.is_active',
        ])
        .orderBy('formType.is_active', 'DESC')
        .addOrderBy('formType.created_at', 'DESC');

      if (queryParam.productKey) {
        query.andWhere('formType.product_key = :productKey', {
          productKey: queryParam.productKey,
        });
      }

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `formType.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<FormTypeEntity>(
        query,
        queryParam,
        'formType',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(FormTypeListDto, list, {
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
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );
      const formTypeExists = await formTypeRepository
        .createQueryBuilder('formType')
        .leftJoinAndSelect('formType.created', 'created')
        .leftJoinAndSelect('formType.updated', 'updated')
        .select([
          'formType',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('formType.id = :id', { id })
        .getOne();

      if (!formTypeExists) {
        throw new NotFoundException('Form Type does not exist');
      }
      return {
        data: plainToInstance(FormTypeDto, formTypeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Form Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive formType');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateFormTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );
      const result = await formTypeRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Form Type does not exist');
      }
      return {
        message: 'Form Type updated successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Form Type with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Form Type with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update formType');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );
      const result = await formTypeRepository.update(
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
      const formTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormTypeEntity,
      );
      const result = await formTypeRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Form Type does not exist or already deleted',
        );
      }
      return { message: 'Form Type deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Form Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete formType');
    }
  }
}
