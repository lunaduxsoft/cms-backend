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
import { CreateInvestigationStageDto } from './dto/create-investigation-stage.dto';
import { InvestigationStageEntity } from './entities/investigation-stage.entity';
import { InvestigationStageListDto } from './dto/investigation-stage-list.dto';
import { InvestigationStageDto } from './dto/investigation-stage.dto';
import { UpdateInvestigationStageDto } from './dto/update-investigation-stage.dto';
import { InvestigationStageBulkUploadRowDto } from './dto/investigation-stage-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class InvestigationStageService {
  private readonly logger = new Logger(InvestigationStageService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-investigation-stage')
    private readonly investigationStageQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadInvestigationStage(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: InvestigationStageBulkUploadRowDto[],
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

      await this.investigationStageQueue.add(
        'bulk-upload-investigation-stage',
        {
          tenantSchema,
          rows: validRows,
          user,
        },
      );

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError(
        'Failed to queue bulk investigation stage upload',
        this.logger,
        error,
      );
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkInvestigationStageRows(
    tenantConnection: DataSource,
    rows: InvestigationStageBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    try {
      const InvestigationStageRepository = queryRunner.manager.getRepository(
        InvestigationStageEntity,
      );

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await InvestigationStageRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Investigation Stage',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Investigation Stage "${name}" already exists.`,
              });

              continue;
            }

            await InvestigationStageRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Investigation Stage',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Investigation Stage "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await InvestigationStageRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Investigation Stage',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: master_name || 'Investigation Stage',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: error.message || 'Unknown error',
          });
        }
      }

      await queryRunner.commitTransaction();
      if (failedAuditLogs.length) {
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
        'Bulk investigation stage upsert from queue failed',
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
    createData: CreateInvestigationStageDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );

      await investigationStageRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Investigation Stage Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Investigation Stage', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Investigation Stage with this name already exists',
        );
      }

      throw new InternalServerErrorException(
        'Failed to Create Investigation Stage',
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<InvestigationStageListDto>> {
    try {
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );
      const query = await investigationStageRepository
        .createQueryBuilder('investigationStage')
        .select([
          'investigationStage.id',
          'investigationStage.name',
          'investigationStage.description',
          'investigationStage.reference_id',
          'investigationStage.is_active',
        ])
        .orderBy('investigationStage.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `investigationStage.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<InvestigationStageEntity>(
          query,
          queryParam,
          'investigationStage',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(InvestigationStageListDto, list, {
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
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );

      const query = await investigationStageRepository
        .createQueryBuilder('investigationStage')
        .select(['investigationStage.id', 'investigationStage.name'])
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
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );
      const investigationStageExists = await investigationStageRepository
        .createQueryBuilder('investigationStage')
        .leftJoinAndSelect('investigationStage.created', 'created')
        .leftJoinAndSelect('investigationStage.updated', 'updated')
        .select([
          'investigationStage',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('investigationStage.id = :id', { id })
        .getOne();

      if (!investigationStageExists) {
        throw new NotFoundException('Investigation Stage does not exist');
      }
      return {
        data: plainToInstance(InvestigationStageDto, investigationStageExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(
        `Error Fetching Investigation Stage with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Investigation Stage',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateInvestigationStageDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );
      const result = await investigationStageRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Investigation Stage does not exist');
      }
      return {
        message: 'Investigation Stage updated successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error updating Investigation Stage with ID ${id}`,
        error,
      );
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Investigation Stage with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Investigation Stage',
          );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );
      const result = await investigationStageRepository.update(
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
      const investigationStageRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          InvestigationStageEntity,
        );
      const result = await investigationStageRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Investigation Stage does not exist or already deleted',
        );
      }
      return { message: 'Investigation Stage deleted successfully' };
    } catch (error) {
      this.logger.error(
        `Error Deleting Investigation Stage with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to soft delete Investigation Stage',
          );
    }
  }
}
