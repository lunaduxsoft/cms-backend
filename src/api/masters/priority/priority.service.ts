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
import { CreatePriorityDto } from './dto/create-priority.dto';
import { PriorityListDto } from './dto/priority-list.dto';
import { PriorityEntity } from './entity/priority.entity';
import { PriorityDto } from './dto/priority.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdatePriorityDto } from './dto/update-priority.dto';
import { PriorityBulkUploadRowDto } from './dto/priority-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class PriorityService {
  private readonly logger = new Logger(PriorityService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-priority')
    private readonly priorityQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async create(
    tenantConnection: DataSource,
    createData: CreatePriorityDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );

      await priorityRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Priority Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Priority', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Priority with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Priority');
    }
  }

  async bulkUploadPriority(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: PriorityBulkUploadRowDto[],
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

      await this.priorityQueue.add('bulk-upload-priority', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk priority upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkPriorityRows(
    tenantConnection: DataSource,
    rows: PriorityBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const priorityRepository =
        queryRunner.manager.getRepository(PriorityEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await priorityRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Unknown',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Priority "${name}" already exists.`,
              });

              continue;
            }

            await priorityRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Unknown',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Priority "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await priorityRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Unknown',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (err) {
          // Capture specific row failure for auditing
          failedAuditLogs.push({
            entityType: master_name || 'Unknown',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: err.message || 'Unknown error',
          });
        }
      }

      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      logError('Bulk priority upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<PriorityListDto>> {
    try {
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );
      const query = await priorityRepository
        .createQueryBuilder('priority')
        .select([
          'priority.id',
          'priority.name',
          'priority.description',
          'priority.reference_id',
          'priority.is_active',
        ])
        .orderBy('priority.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `priority.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<PriorityEntity>(
        query,
        queryParam,
        'priority',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(PriorityListDto, list, {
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
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );

      const query = await priorityRepository
        .createQueryBuilder('priority')
        .select(['priority.id', 'priority.name'])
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
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );
      const priorityExists = await priorityRepository
        .createQueryBuilder('priority')
        .leftJoinAndSelect('priority.created', 'created')
        .leftJoinAndSelect('priority.updated', 'updated')
        .select([
          'priority',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('priority.id = :id', { id })
        .getOne();

      if (!priorityExists) {
        throw new NotFoundException('Priority does not exist');
      }
      return {
        data: plainToInstance(PriorityDto, priorityExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Priority with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive priority');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdatePriorityDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );
      const result = await priorityRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Priority does not exist');
      }
      return {
        message: 'Priority Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Priority with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Priority with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Priority');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );
      const result = await priorityRepository.update(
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
      const priorityRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        PriorityEntity,
      );
      const result = await priorityRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Priority does not exist or already deleted',
        );
      }
      return { message: 'Priority deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Priority with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete priority');
    }
  }
}
