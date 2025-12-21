import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CreateFormFieldDependencyDto } from './dto/create-form-field-dependency.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormFieldDependencyEntity } from './entities/form-field-dependency.entity';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { UpdateFormFieldDependencyDto } from './dto/update-form-field-dependency.dto';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { FormFieldDependencyDto } from './dto/form-field-dependency.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { FormFieldDependencyListDto } from './dto/form-field-dependency-list.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';

@Injectable()
export class FormFieldDependencyService {
  private readonly logger = new Logger(FormFieldDependencyService.name);
  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createFormFieldDependency(
    tenantConnection: DataSource,
    createformFieldDependency: CreateFormFieldDependencyDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      await formFieldDependencyRepository.insert({
        ...createformFieldDependency,
        created: { id: user.id },
      });

      return {
        message: 'Form Field Dependency created successfully',
      };
    } catch (error) {
      logError(`Error creating Form Field Dependency`, this.logger, error);

      if (error.code === '23505') {
        throw new ConflictException(
          'Within a single form, a dependent field cannot be linked to multiple control fields',
        );
      }
      throw new InternalServerErrorException(
        `Failed to create Form Field Dependency`,
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    formId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormFieldDependencyListDto>> {
    try {
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      const query = await formFieldDependencyRepository
        .createQueryBuilder('formFieldDependency')
        .leftJoinAndSelect('formFieldDependency.control_field', 'control_field')
        .leftJoinAndSelect(
          'formFieldDependency.dependent_field',
          'dependent_field',
        )
        .leftJoinAndSelect('formFieldDependency.created', 'created')
        .select([
          'formFieldDependency.id',
          'formFieldDependency.form_id',
          'formFieldDependency.created_at',
          'formFieldDependency.updated_at',
          'formFieldDependency.is_active',
          'control_field.id',
          'control_field.name',
          'dependent_field.id',
          'dependent_field.name',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('formFieldDependency.form_id = :id', { id: formId })
        .orderBy('formFieldDependency.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['control_field.name', 'dependent_field.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<FormFieldDependencyEntity>(
          query,
          queryParam,
          'formFieldDependency',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(FormFieldDependencyListDto, list, {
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
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      const formFieldDependencyExists = await formFieldDependencyRepository
        .createQueryBuilder('formFieldDependency')
        .leftJoinAndSelect('formFieldDependency.created', 'created')
        .leftJoinAndSelect('formFieldDependency.updated', 'updated')
        .select([
          'formFieldDependency',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('formFieldDependency.id = :id', { id })
        .getOne();

      if (!formFieldDependencyExists) {
        throw new NotFoundException('Form Field Dependency does not exist');
      }
      return {
        data: plainToInstance(
          FormFieldDependencyDto,
          formFieldDependencyExists,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      logError(
        `Error Fetching Form Field Dependency with ID ${id}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Form Field Dependency',
          );
    }
  }

  async updateFormFieldDependency(
    tenantConnection: DataSource,
    id: Uuid,
    updateformFieldDependency: UpdateFormFieldDependencyDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      const result = await formFieldDependencyRepository.update(id, {
        updated: { id: user.id },
        ...updateformFieldDependency,
      });

      if (result.affected === 0) {
        throw new NotFoundException('Role does not exist');
      }

      return {
        message: 'Form Field Dependency updated successfully',
      };
    } catch (error) {
      logError(`Error updating Form Field Dependency`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to update Form Field Dependency`,
      );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      const result = await formFieldDependencyRepository.update(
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
      const formFieldDependencyRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          FormFieldDependencyEntity,
        );

      const result = await formFieldDependencyRepository.delete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Form Field Dependency does not exist or already deleted',
        );
      }

      return { message: 'Form Field Dependency deleted successfully' };
    } catch (error) {
      this.logger.error(
        `Error deleting Form Field Dependency with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete Form Field Dependency',
          );
    }
  }
}
