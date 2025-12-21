import {
  Injectable,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  ConflictException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FormEntity } from '../entities/form.entity';
import { PageEntity } from '../../page/entities/page.entity';
import { CreateFormDto } from '../dto/create-form.dto';
import { FormListDto } from '../dto/form-list.dto';
import { FormDto } from '../dto/form.dto';
import { UpdateFormDto } from '../dto/update-form.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { ProductKeyParamOptionsDto } from 'src/common/dto/product-key-query-options.dto.';
import { FormType } from 'src/constants/enums/form-fields.enum';
import { FormQueryParamOptions } from 'src/common/dto/form-query-param-options.dto';

@Injectable()
export class FormService {
  private readonly logger = new Logger(FormService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async createForm(
    tenantConnection: DataSource,
    createFormData: CreateFormDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const formRepository = queryRunner.manager.getRepository(FormEntity);
      const pageRepository = queryRunner.manager.getRepository(PageEntity);

      const formResult = await formRepository.save({
        ...createFormData,
        type: FormType.FORM,
        version: createFormData.version || '1.0',
        form_types: createFormData.form_type_ids.map((formTypeId) => ({
          id: formTypeId,
        })),
        created: { id: user.id },
      });
      const formId = formResult.id;

      const pageResult = await pageRepository.insert({
        form: { id: formId },
        created: { id: user.id },
      });
      await queryRunner.commitTransaction();
      return {
        message: 'Form Created Successfully',
        data: { form_id: formId, page_id: pageResult.identifiers[0].id },
      };
    } catch (error) {
      await queryRunner.rollbackTransaction();
      this.logger.error('Error Creating Form', error);
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Form with this name already exists');
      }
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to create form');
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: FormQueryParamOptions,
  ): Promise<OffsetPaginatedDto<FormListDto>> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );
      const query = await formRepository
        .createQueryBuilder('form')
        .leftJoinAndMapMany('form.form_types', 'form.form_types', 'form_types')
        .select([
          'form.id',
          'form.product_key',
          'form.type',
          'form.name',
          'form.description',
          'form.form_entry_type',
          'form.version',
          'form_types.id',
          'form_types.name',
          'form.is_active',
          'form.created_at',
          'form.updated_at',
        ])
        .orderBy('form.is_active', 'DESC')
        .addOrderBy('form.created_at', 'DESC');

      if (queryParam.productKey) {
        query.andWhere('form.product_key = :productKey', {
          productKey: queryParam.productKey,
        });
      }

      if (queryParam.formType) {
        query.andWhere('form.type = :type', {
          type: queryParam.formType,
        });
      }

      if (queryParam.q) {
        const searchFields = [
          'form.name',
          'form.description',
          'form.form_entry_type',
          'form_types.name',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<FormEntity>(
        query,
        queryParam,
        'form',
        { skipCount: false, takeAll: false },
      );
      return new OffsetPaginatedDto(
        plainToInstance(FormListDto, list, { excludeExtraneousValues: true }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error Fetching Forms', error);
      throw new InternalServerErrorException('Failed to retrieve forms');
    }
  }

  async getById(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );

      const form = await formRepository
        .createQueryBuilder('form')
        .leftJoinAndSelect('form.form_types', 'form_type')
        .leftJoinAndSelect('form.pages', 'pages')
        .leftJoinAndSelect('pages.formFields', 'formFields')
        .leftJoinAndSelect('formFields.field', 'field')
        .leftJoinAndSelect('field.options', 'options')
        .leftJoinAndSelect('form.created', 'created')
        .leftJoinAndSelect('form.updated', 'updated')
        .where('form.id = :id', { id })
        .select([
          'form',
          'pages',
          'formFields',
          'field.id',
          'field.name',
          'field.type',
          'options.id',
          'options.name',
          'options.is_active',
          'form_type.id',
          'form_type.name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .orderBy('formFields.sequence_order', 'ASC')
        .getOne();

      if (!form) throw new NotFoundException('Form does not exist');

      return {
        data: plainToInstance(FormDto, form, { excludeExtraneousValues: true }),
      };
    } catch (error) {
      this.logger.error(`Error retrieving form ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve form');
    }
  }

  async updateForm(
    tenantConnection: DataSource,
    formId: Uuid,
    updateFormData: UpdateFormDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const formRepository = queryRunner.manager.getRepository(FormEntity);

      const { form_type_ids, ...restUpdateData } = updateFormData;

      const result = await formRepository.update(formId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (result.affected === 0) {
        throw new NotFoundException('Form does not exist');
      }

      if (form_type_ids && form_type_ids !== undefined) {
        await queryRunner.manager
          .createQueryBuilder()
          .delete()
          .from('form_type_mapping')
          .where('form_id = :formId', { formId })
          .execute();

        await queryRunner.manager
          .createQueryBuilder()
          .insert()
          .into('form_type_mapping')
          .values(
            form_type_ids.map((formTypeId) => ({
              form_id: formId,
              form_type_id: formTypeId,
            })),
          )
          .execute();
      }
      await queryRunner.commitTransaction();

      return { message: 'Form updated successfully' };
    } catch (error) {
      logError('Error updating form', this.logger, error);
      await queryRunner.rollbackTransaction();
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update form');
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );
      const result = await formRepository.update(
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
      this.logger.error(`Error toggling status for IDs ${updateIDs}`, error);
      throw new InternalServerErrorException('Failed to update status');
    }
  }

  async delete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const formRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FormEntity,
      );
      const result = await formRepository.delete(id);
      if (result.affected === 0)
        throw new NotFoundException('Form does not exist or already deleted');
      return { message: 'Form deleted successfully' };
    } catch (error) {
      this.logger.error(`Error deleting form ${id}`, error);
      throw new InternalServerErrorException('Failed to delete form');
    }
  }
}
