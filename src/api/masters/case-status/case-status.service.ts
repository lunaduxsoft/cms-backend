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
import { CreateCaseStatusDto } from './dto/create-case-status.dto';
import { CaseStatusEntity } from './entities/case-status.entity';
import { CaseStatusListDto } from './dto/case-status-list.dto';
import { UpdateCaseStatusDto } from './dto/update-case-status.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { CaseStatusBulkUploadRowDto } from './dto/case-status-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { CaseStatusDto } from './dto/case-status.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class CaseStatusService {
  private readonly logger = new Logger(CaseStatusService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-case-status')
    private readonly statusQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadStatus(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: CaseStatusBulkUploadRowDto[],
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

      await this.statusQueue.add('bulk-upload-case-status', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk status upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkStatusRows(
    tenantConnection: DataSource,
    rows: CaseStatusBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const statusRepository =
        queryRunner.manager.getRepository(CaseStatusEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await statusRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Case Status',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Case Status "${name}" already exists.`,
              });

              continue;
            }

            await statusRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Case Status',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Case Status "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await statusRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Case Status',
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
      logError('Bulk status upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateCaseStatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );

      await statusRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Case Status Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Case Status', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Case Status with this name already exists',
        );
      }

      throw new InternalServerErrorException('Failed to Create Case Status');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseStatusListDto>> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );
      const query = await statusRepository
        .createQueryBuilder('case_status')
        .select([
          'case_status.id',
          'case_status.name',
          'case_status.description',
          'case_status.reference_id',
          'case_status.is_active',
        ])
        .orderBy('case_status.is_active', 'DESC')
        .addOrderBy('case_status.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = [
          'case_status.name',
          'case_status.description',
          'case_status.reference_id',
        ]; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<CaseStatusEntity>(
        query,
        queryParam,
        'status',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(CaseStatusListDto, list, {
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
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );

      const query = await statusRepository
        .createQueryBuilder('case_status')
        .select(['case_status.id', 'case_status.name'])
        .where('case_status.is_active = true')
        .orderBy('case_status.created_at', 'DESC')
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
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );
      const statusExists = await statusRepository
        .createQueryBuilder('case_status')
        .leftJoinAndSelect('case_status.created', 'created')
        .leftJoinAndSelect('case_status.updated', 'updated')
        .select([
          'case_status',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('case_status.id = :id', { id })
        .getOne();

      if (!statusExists) {
        throw new NotFoundException('Case Status does not exist');
      }
      return {
        data: plainToInstance(CaseStatusDto, statusExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Case Status with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive status');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateCaseStatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );
      const result = await statusRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Case Status does not exist');
      }
      return {
        message: 'Case Status Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Case Status with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Case Status with this name already exists',
        );
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update status');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );
      const result = await statusRepository.update(
        { id: In(updateIDs.ids) },
        {
          is_active: () => 'NOT is_active',
          updated: { id: user.id },
        },
      );

      if (result.affected === 0) {
        throw new NotFoundException('No records found for the provided IDs');
      }

      return { message: 'Case Status updated successfully' };
    } catch (error) {
      this.logger.error(`Error Updating with ID ${updateIDs}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Update Case Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,

    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const statusRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        CaseStatusEntity,
      );
      const result = await statusRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Case Status does not exist or already deleted',
        );
      }
      return { message: 'Case Status deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Case Status with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to Soft Delete Case Status');
    }
  }
}
