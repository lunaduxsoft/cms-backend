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
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CreateInvestigationTypeDto } from './dto/create-investigation-type.dto';
import { InvestigationTypeEntity } from './entities/investigation-type.entity';
import { InvestigationTypeListDto } from './dto/investigation-type-list.dto';
import { InvestigationTypeDto } from './dto/investigation-type.dto';
import { InvestigationTypeBulkUploadRowDto } from './dto/investigation-type-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class InvestigationTypeService {
  private readonly logger = new Logger(InvestigationTypeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-investigation-type')
    private readonly investigationTypeQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadInvestigationType(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: InvestigationTypeBulkUploadRowDto[],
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

      await this.investigationTypeQueue.add('bulk-upload-investigation-type', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError(
        'Failed to queue bulk investigation type upload',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkInvestigationTypeRows(
    tenantConnection: DataSource,
    rows: InvestigationTypeBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const investigationTypeRepository = queryRunner.manager.getRepository(
        InvestigationTypeEntity,
      );

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await investigationTypeRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Investigation Type',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Investigation Type "${name}" already exists.`,
              });

              continue;
            }

            await investigationTypeRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Investigation Type',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Investigation Type "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await investigationTypeRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Investigation Type',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {}
      }

      await queryRunner.commitTransaction();

      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      logError(
        'Bulk investigation type upsert from queue failed',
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
    createData: CreateInvestigationTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );

      await investigationTypeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Investigation Type Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Investigation Type', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Investigation Type with this name already exists',
        );
      }

      throw new InternalServerErrorException(
        'Failed to Create Investigation Type',
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<InvestigationTypeListDto>> {
    try {
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );
      const query = await investigationTypeRepository
        .createQueryBuilder('investigationType')
        .select([
          'investigationType.id',
          'investigationType.name',
          'investigationType.description',
          'investigationType.reference_id',
          'investigationType.is_active',
        ])
        .orderBy('investigationType.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `investigationType.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<InvestigationTypeEntity>(
          query,
          queryParam,
          'investigationType',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(InvestigationTypeListDto, list, {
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
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );

      const query = await investigationTypeRepository
        .createQueryBuilder('investigationType')
        .select(['investigationType.id', 'investigationType.name'])
        .getMany();

      return {
        data: plainToInstance(MinimalObjectDto, query, {
          excludeExtraneousValues: true,
        }),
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
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );
      const investigationTypeExists = await investigationTypeRepository
        .createQueryBuilder('investigationType')
        .leftJoinAndSelect('investigationType.created', 'created')
        .leftJoinAndSelect('investigationType.updated', 'updated')
        .select([
          'investigationType',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('investigationType.id = :id', { id })
        .getOne();

      if (!investigationTypeExists) {
        throw new NotFoundException('Investigation Type does not exist');
      }
      return {
        data: plainToInstance(InvestigationTypeDto, investigationTypeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(
        `Error fetching Investigation Type with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Investigation Type',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: CreateInvestigationTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );
      const result = await investigationTypeRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Investigation Type does not exist');
      }
      return {
        message: 'Investigation Type updated successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error updating Investigation Type with ID ${id}`,
        error,
      );
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Investigation Type with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Investigation Type',
          );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );
      const result = await investigationTypeRepository.update(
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
      const investigationTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        InvestigationTypeEntity,
      );
      const result = await investigationTypeRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Investigation Type does not exist or already deleted',
        );
      }
      return { message: 'Investigation Type deleted successfully' };
    } catch (error) {
      this.logger.error(
        `Error deleting Investigation Type with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to soft delete Investigation Type',
          );
    }
  }
}
