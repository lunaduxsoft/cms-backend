import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { CreateFieldDto } from '../dto/create-field.dto';
import { UpdateFieldDto } from '../dto/update-field.dto';
import { Uuid } from 'src/common/types/common.type';
import { FieldDto } from '../dto/field.dto';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { FieldListDto } from '../dto/field-list.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { FieldEntity } from '../entites/field.entity';
import { FieldOptionEntity } from '../entites/field-option.entity';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';

@Injectable()
export class FieldService {
  private readonly logger = new Logger(FieldService.name);

  constructor(private readonly repositoryProvider: RepositoryProvider) {}

  async create(
    tenantConnection: DataSource,
    createData: CreateFieldDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const fieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );

      const { options, ...fieldData } = createData;

      const field = await fieldRepository.insert({
        ...fieldData,
        created: { id: user.id },
      });

      // Insert Field Options if present
      if (options && options.length > 0) {
        const fieldOptionRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          FieldOptionEntity,
        );

        const fieldOptions = options.map((option) => ({
          field: { id: field.identifiers[0].id },
          name: option,
          created: { id: user.id },
        }));
        await fieldOptionRepository.insert(fieldOptions);
      }

      return {
        message: 'Field Created Successfully',
        data: {
          field_id: field.identifiers[0].id,
          field_name: createData.name,
        },
      };
    } catch (error) {
      this.logger.error('Error Creating New Field', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Field Already Exists');
      }

      throw new InternalServerErrorException('Failed to Create Field');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<FieldListDto>> {
    try {
      const fieldRepository = await this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );
      const query = fieldRepository
        .createQueryBuilder('field')
        .leftJoinAndSelect('field.options', 'options')
        .select([
          'field.id',
          'field.name',
          'field.type',
          'field.is_active',
          'field.created_at',
          'options.id',
          'options.name',
        ])
        .orderBy('field.created_at', 'DESC');

      if (queryParam.q) {
        query.andWhere('field.name ILIKE :q', { q: `%${queryParam.q}%` });
      }

      if (queryParam.all) {
        const list = await query.getMany();
        return new OffsetPaginatedDto(
          plainToInstance(FieldListDto, list, {
            excludeExtraneousValues: true,
          }),
          {
            totalRecords: list.length,
            totalPages: 1,
            currentPage: 1,
            limit: list.length,
          },
        );
      }

      const [list, metaDto] = await applyPaginationAndColumns<FieldEntity>(
        query,
        queryParam,
        'field',
        { skipCount: false, takeAll: false },
      );

      return new OffsetPaginatedDto(
        plainToInstance(FieldListDto, list, { excludeExtraneousValues: true }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error Fetching Fields', error);
      throw new InternalServerErrorException('Failed to Retrieve Fields');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const fieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );

      const query = await fieldRepository
        .createQueryBuilder('field')
        .select(['field.id', 'field.name', 'field.type'])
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
      const fieldRepository = await this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );
      const fieldExists = await fieldRepository
        .createQueryBuilder('field')
        .leftJoinAndSelect('field.options', 'options')
        .leftJoinAndSelect('field.created', 'created')
        .leftJoinAndSelect('field.updated', 'updated')
        .select([
          'field',
          'options.id',
          'options.name',
          'options.is_active',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('field.id = :id', { id })
        .getOne();

      if (!fieldExists) {
        throw new NotFoundException('Field does not exist');
      }

      return {
        data: plainToInstance(FieldDto, fieldExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Field with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Retrieve Field');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateFieldDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const fieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );
      const { options, ...fieldData } = updateData;

      const result = await fieldRepository.update(id, {
        ...fieldData,
        updated: { id: user.id },
      });

      if (options && options.length > 0) {
        const fieldOptionRepository = this.repositoryProvider.getRepository(
          tenantConnection,
          FieldOptionEntity,
        );

        for (const option of options) {
          if (option.id) {
            await fieldOptionRepository.update(
              { id: option.id, field: { id } },
              {
                name: option.name,
                updated: { id: user.id },
                ...(option.is_active !== undefined && {
                  is_active: option.is_active,
                }),
              },
            );
          } else {
            await fieldOptionRepository.insert({
              field: { id },
              name: option.name,
              created: { id: user.id },
            });
          }
        }
      }

      if (result.affected === 0) {
        throw new NotFoundException('Field does not exist');
      }

      return {
        message: 'Field Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Field with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Field Already Exists');
      }

      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update Field');
    }
  }

  async toggleFieldStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const fieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );
      const result = await fieldRepository.update(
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
        : new InternalServerErrorException('Failed to Update Status');
    }
  }

  async toggleFieldOptionStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const fieldOptionRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldOptionEntity,
      );

      const result = await fieldOptionRepository.update(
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
        : new InternalServerErrorException('Failed to Update Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,
    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const fieldRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        FieldEntity,
      );
      const result = await fieldRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Field does not exist or already deleted');
      }
      return { message: 'Field deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Field with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Delete Field');
    }
  }
}
