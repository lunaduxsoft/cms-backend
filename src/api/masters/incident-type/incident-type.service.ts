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
import { CreateIncidentTypeDto } from './dto/create-incident-type.dto';
import { IncidentTypeEntity } from './entities/incident-type.entity';
import { IncidentTypeListDto } from './dto/incident-type-list.dto';
import { UpdateIncidentTypeDto } from './dto/update-incident-type.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { IncidentTypeBulkUploadRowDto } from './dto/incident-type-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class IncidentTypeService {
  private readonly logger = new Logger(IncidentTypeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-incident-type')
    private readonly incidentTypeQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadIncidentType(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: IncidentTypeBulkUploadRowDto[],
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

      await this.incidentTypeQueue.add('bulk-upload-incident-type', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk incident type upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkIncidentTypeRows(
    tenantConnection: DataSource,
    rows: IncidentTypeBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const incidentTypeRepository =
        queryRunner.manager.getRepository(IncidentTypeEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await incidentTypeRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Incident Type',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Incident Type "${name}" already exists.`,
              });

              continue;
            }

            await incidentTypeRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Incident Type',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Incident Type "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await incidentTypeRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Incident Type',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {}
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
        'Bulk incident type upsert from queue failed',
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
    createData: CreateIncidentTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );

      await incidentTypeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Incident Type Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Incident Type', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Incident Type with this name already exists',
        );
      }

      throw new InternalServerErrorException('Failed to Create Incident Type');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<IncidentTypeListDto>> {
    try {
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );
      const query = await incidentTypeRepository
        .createQueryBuilder('incidentType')
        .select([
          'incidentType.id',
          'incidentType.name',
          'incidentType.description',
          'incidentType.reference_id',
          'incidentType.is_active',
        ])
        .orderBy('incidentType.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `incidentType.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] =
        await applyPaginationAndColumns<IncidentTypeEntity>(
          query,
          queryParam,
          'incidentType',
          {
            skipCount: false,
            takeAll: false,
          },
        );

      return new OffsetPaginatedDto(
        plainToInstance(IncidentTypeListDto, list, {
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
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );

      const query = await incidentTypeRepository
        .createQueryBuilder('incidentType')
        .select(['incidentType.id', 'incidentType.name'])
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
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );
      const incidentTypeExists = await incidentTypeRepository
        .createQueryBuilder('incidentType')
        .leftJoinAndSelect('incidentType.created', 'created')
        .leftJoinAndSelect('incidentType.updated', 'updated')
        .select([
          'incidentType',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('incidentType.id = :id', { id })
        .getOne();

      if (!incidentTypeExists) {
        throw new NotFoundException('Incident Type does not exist');
      }
      return {
        data: plainToInstance(IncidentTypeListDto, incidentTypeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Incident Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Incident Type');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateIncidentTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );
      const result = await incidentTypeRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Incident Type does not exist');
      }
      return {
        message: 'Incident Type Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Incident Type with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Incident Type with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Incident Type');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );
      const result = await incidentTypeRepository.update(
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
      const incidentTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        IncidentTypeEntity,
      );
      const result = await incidentTypeRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Incident Type does not exist or already deleted',
        );
      }
      return { message: 'Incident Type deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Incident Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to soft delete Incident Type',
          );
    }
  }
}
