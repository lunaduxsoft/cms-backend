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
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CreateFormFieldCopyDownDto } from './dto/create-form-field-copy-down.dto';
import { FormFieldCopyDownListDto } from './dto/form-field-copy-down.dto-list.dto';
import { FormFieldCopyDownDto } from './dto/form-field-copy-down.dto';
import { UpdateFormFieldCopyDownDto } from './dto/update-form-field-copy-down.dto';
import { FormFieldCopyDownEntity } from './entities/form-field-copy-down.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CopyDownRulesDto } from './dto/copy-down-rules.dto';

@Injectable()
export class FormFieldCopyDownService {
  private readonly logger = new Logger(FormFieldCopyDownService.name);
  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateFormFieldCopyDownDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldCopyDownRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );

      await formFieldCopyDownRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Form Field Copy Down Rule created successfully',
      };
    } catch (error) {
      logError(
        `Error creating Form Field Copy Copy Down Rule`,
        this.logger,
        error,
      );

      if (error.code === '23505') {
        throw new ConflictException(
          'Within a single form, a copy to field cannot be linked to multiple copy from fields',
        );
      }
      throw new InternalServerErrorException(
        `Failed to create Form Field Copy Down Rule`,
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    formId: Uuid,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FormFieldCopyDownListDto>> {
    try {
      const formFieldCopyDownRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );

      const query = await formFieldCopyDownRepository
        .createQueryBuilder('formFieldCopyDown')
        .leftJoinAndSelect(
          'formFieldCopyDown.copy_from_field',
          'copy_from_field',
        )
        .leftJoinAndSelect('formFieldCopyDown.copy_to_field', 'copy_to_field')
        .leftJoinAndSelect('formFieldCopyDown.created', 'created')
        .select([
          'formFieldCopyDown.id',
          'formFieldCopyDown.copy_from_form_id',
          'formFieldCopyDown.created_at',
          'formFieldCopyDown.updated_at',
          'formFieldCopyDown.is_active',
          'copy_from_field.id',
          'copy_from_field.name',
          'copy_to_field.id',
          'copy_to_field.name',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
        ])
        .where('formFieldCopyDown.copy_from_form_id = :id', { id: formId })
        .orderBy('formFieldCopyDown.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['copy_from_field.name', 'copy_to_field.name']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<FormFieldCopyDownEntity>(
          query,
          queryParam,
          'formFieldCopyDown',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(FormFieldCopyDownListDto, list, {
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
      const formFieldCopyAsIsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );
      const recordExists = await formFieldCopyAsIsRepository
        .createQueryBuilder('formFieldCopyDown')
        .leftJoinAndSelect('formFieldCopyDown.created', 'created')
        .leftJoinAndSelect('formFieldCopyDown.updated', 'updated')
        .select([
          'formFieldCopyDown',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('formFieldCopyDown.id = :id', { id })
        .getOne();

      if (!recordExists) {
        throw new NotFoundException('Form Field Copy Down Rule does not exist');
      }

      return {
        data: plainToInstance(FormFieldCopyDownDto, recordExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      logError(
        `Error Fetching Form Field Copy Down Rule with ID ${id}`,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Form Field Copy Down Rule',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateFormFieldCopyDownDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldCopyDownRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );

      const result = await formFieldCopyDownRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });

      if (result.affected === 0) {
        throw new NotFoundException('Record does not exist');
      }

      return {
        message: 'Form Field Copy Down Rule updated successfully',
      };
    } catch (error) {
      logError(`Error updating Form Field Copy Down Rule`, this.logger, error);
      throw new InternalServerErrorException(
        `Failed to update Form Field Copy Down Rule`,
      );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formFieldCopyAsIsRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );

      const result = await formFieldCopyAsIsRepository.update(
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
      const formFieldCopyDownRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormFieldCopyDownEntity,
      );

      const result = await formFieldCopyDownRepository.delete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Form Field Copy Is As does not exist or already deleted',
        );
      }

      return { message: 'Form Field Copy Down Rule deleted successfully' };
    } catch (error) {
      this.logger.error(
        `Error deleting Form Field Copy Down Rule with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to delete Form Field Copy Down Rule',
          );
    }
  }

  async getValidationRules(): Promise<CommonResponseDto> {
    try {
      return {
        data: Object.values(CopyDownRulesDto),
      };
    } catch (error) {
      logError(
        'Error retreiving copy down validation rules',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to retreive copy down validation rules',
      );
    }
  }
}
