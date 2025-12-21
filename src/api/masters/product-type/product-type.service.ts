import {
  Injectable,
  ConflictException,
  NotFoundException,
  Logger,
  InternalServerErrorException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateProductTypeDto } from './dto/create-product-type.dto';
import { ProductTypeEntity } from './entities/product-type.entity';
import { ProductTypeListDto } from './dto/product-type-list.dto';
import { ProductTypeDto } from './dto/product-type.dto';
import { UpdateProductTypeDto } from './dto/update-product-type.dto';
import { ProductTypeBulkUploadRowDto } from './dto/product-type-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';

@Injectable()
export class ProductTypeService {
  private readonly logger = new Logger(ProductTypeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-product-type')
    private readonly productTypeQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadProductType(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: ProductTypeBulkUploadRowDto[],
    invalidRows: ExcelRowAuditLogErrorDto[],
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      if (invalidRows.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          invalidRows,
          user,
        );
      }

      if (validRows.length === 0) {
        throw new BadRequestException('No Valid Rows');
      }

      await this.productTypeQueue.add('bulk-product-type-upsert', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk product type upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkProductTypeRows(
    tenantConnection: DataSource,
    rows: ProductTypeBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const productTypeRepository =
        queryRunner.manager.getRepository(ProductTypeEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await productTypeRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Product Type',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Product Type "${name}" already exists.`,
              });

              continue;
            }

            await productTypeRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Product Type',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Product Type "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await productTypeRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Product Type',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: master_name || 'Product Type',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: error.message || 'Unknown error',
          });
        }
      }

      if (failedAuditLogs.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      logError(
        'Bulk product type upload from queue failed',
        this.logger,
        error,
      );
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateProductTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );

      await productTypeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Product Type Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Product Type', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Product Type with this name already exists',
        );
      }

      throw new InternalServerErrorException('Failed to Create Product Type');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ProductTypeListDto>> {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );
      const query = await productTypeRepository
        .createQueryBuilder('productType')
        .select([
          'productType.id',
          'productType.name',
          'productType.description',
          'productType.reference_id',
          'productType.is_active',
        ])
        .orderBy('productType.is_active', 'DESC')
        .addOrderBy('productType.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `productType.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<ProductTypeEntity>(
          query,
          queryParam,
          'productType',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(ProductTypeListDto, list, {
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
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );

      const query = await productTypeRepository
        .createQueryBuilder('productType')
        .select(['productType.id', 'productType.name'])
        .where('productType.is_active = true')
        .orderBy('productType.created_at', 'DESC')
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
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );
      const productTypeExists = await productTypeRepository
        .createQueryBuilder('productType')
        .leftJoinAndSelect('productType.created', 'created')
        .leftJoinAndSelect('productType.updated', 'updated')
        .select([
          'productType',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('productType.id = :id', { id })
        .getOne();

      if (!productTypeExists) {
        throw new NotFoundException('Product Type does not exist');
      }
      return {
        data: plainToInstance(ProductTypeDto, productTypeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Product Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Product Type');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateProductTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );
      const result = await productTypeRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Product Type does not exist');
      }
      return {
        message: 'Product Type updated successfully',
      };
    } catch (error) {
      this.logger.error(`Error updating Product Type with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Product Type with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Product Type');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );
      const result = await productTypeRepository.update(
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
      this.logger.error(`Error updating with ID ${updateIDs}`, error);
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
      const productTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ProductTypeEntity,
      );
      const result = await productTypeRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Product Type does not exist or already deleted',
        );
      }
      return { message: 'Product Type deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Product Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to soft delete Product Type',
          );
    }
  }
}
