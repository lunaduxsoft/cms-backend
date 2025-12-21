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
import { CreateIncidentCategorizationDto } from './dto/create-incident-categorization.dto';
import { IncidentCategorizationListDto } from './dto/incident-categorization-list.dto';
import { IncidentCategorizationEntity } from './entity/incident-categorization.entity';
import { IncidentCategorizationDto } from './dto/incident-categorization.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdateIncidentCategorizationDto } from './dto/update-incident categorization.dto';
import { IncidentCategorizationBulkUploadRowDto } from './dto/incident-categorization-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class IncidentCategorizationService {
  private readonly logger = new Logger(IncidentCategorizationService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-fraud-nature')
    private readonly incidentCategorizationQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadIncidentCategorization(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: IncidentCategorizationBulkUploadRowDto[],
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

      await this.incidentCategorizationQueue.add('bulk-upload-fraud-nature', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk fraud nature upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkFraudNatureRows(
    tenantConnection: DataSource,
    rows: IncidentCategorizationBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const incidentCategorizationRepository =
        queryRunner.manager.getRepository(IncidentCategorizationEntity);

      for (const row of rows) {
        const { action_type, name, master_name, ...rest } = row;

        try {
          const existing = await incidentCategorizationRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Incident Categorization',
                rowNumber: row.rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `FraudNature "${name}" already exists.`,
              });
              continue;
            }

            await incidentCategorizationRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Incident Categorization',
                rowNumber: row.rowNumber,
                // rowData: row,
                errorMessage: `FraudNature "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await incidentCategorizationRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Incident Categorization',
              rowNumber: row.rowNumber,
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
        'Bulk fraud nature upsert from queue failed',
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
    createData: CreateIncidentCategorizationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );

      await incidentCategorizationRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Incident Categorization Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Incident Categorization', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Incident Categorization with this name already exists',
        );
      }

      throw new InternalServerErrorException(
        'Failed to Create Incident Categorization',
      );
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<IncidentCategorizationListDto>> {
    try {
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );
      const query = await incidentCategorizationRepository
        .createQueryBuilder('incidentCategorization')
        .select([
          'incidentCategorization.id',
          'incidentCategorization.name',
          'incidentCategorization.description',
          'incidentCategorization.reference_id',
          'incidentCategorization.is_active',
        ])
        .orderBy('incidentCategorization.is_active', 'DESC')
        .addOrderBy('incidentCategorization.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `incidentCategorization.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<IncidentCategorizationEntity>(
          query,
          queryParam,
          'incidentCategorization',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(IncidentCategorizationListDto, list, {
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
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );

      const query = await incidentCategorizationRepository
        .createQueryBuilder('incidentCategorization')
        .select(['incidentCategorization.id', 'incidentCategorization.name'])
        .where('incidentCategorization.is_active = true')
        .orderBy('incidentCategorization.created_at', 'DESC')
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
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );
      const incidentCategorizationExists =
        await incidentCategorizationRepository
          .createQueryBuilder('incidentCategorization')
          .leftJoinAndSelect('incidentCategorization.created', 'created')
          .leftJoinAndSelect('incidentCategorization.updated', 'updated')
          .select([
            'incidentCategorization',
            'created.id',
            'created.first_name',
            'created.middle_name',
            'created.last_name',
            'updated.id',
            'updated.first_name',
            'updated.middle_name',
            'updated.last_name',
          ])
          .where('incidentCategorization.id = :id', { id })
          .getOne();

      if (!incidentCategorizationExists) {
        throw new NotFoundException('Incident Categorization does not exist');
      }
      return {
        data: plainToInstance(
          IncidentCategorizationDto,
          incidentCategorizationExists,
          {
            excludeExtraneousValues: true,
          },
        ),
      };
    } catch (error) {
      this.logger.error(
        `Error Fetching Incident Categorization with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to retreive Incident Categorization',
          );
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateIncidentCategorizationDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );
      const result = await incidentCategorizationRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Incident Categorization does not exist');
      }
      return {
        message: 'Incident Categorization Updated Successfully',
      };
    } catch (error) {
      this.logger.error(
        `Error Updating Incident Categorization with ID ${id}`,
        error,
      );
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Incident Categorization with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to update Incident Categorization',
          );
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );
      const result = await incidentCategorizationRepository.update(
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
      const incidentCategorizationRepository =
        this.repositoryProvider.getRepository(
          tenantConnection,
          IncidentCategorizationEntity,
        );
      const result = await incidentCategorizationRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Incident Categorization does not exist or already deleted',
        );
      }
      return { message: 'Incident Categorization deleted successfully' };
    } catch (error) {
      this.logger.error(
        `Error Deleting Incident Categorization with ID ${id}`,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to soft delete Incident Categorization',
          );
    }
  }
}
