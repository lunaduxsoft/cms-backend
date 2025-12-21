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
import { CreateImpactDto } from './dto/create-impact.dto';
import { ImpactListDto } from './dto/impact-list.dto';
import { ImpactEntity } from './entities/impact.entity';
import { ImpactDto } from './dto/impact.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { UpdateImpactDto } from './dto/update-impact.dto';
import { ImpactBulkUploadRowDto } from './dto/impact-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ImpactService {
  private readonly logger = new Logger(ImpactService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-impact')
    private readonly impactQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadImpact(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: ImpactBulkUploadRowDto[],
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

      await this.impactQueue.add('bulk-upload-impact', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk impact upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkImpactRows(
    tenantConnection: DataSource,
    rows: ImpactBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    try {
      const impactRepository = queryRunner.manager.getRepository(ImpactEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await impactRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Impact',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Impact "${name}" already exists.`,
              });
              continue;
            }

            await impactRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Impact',
                rowNumber: row.rowNumber,
                // rowData: row,
                errorMessage: `Impact "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await impactRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Role',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: master_name || 'Role',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: error.message || 'Unknown error',
          });
        }
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      if (failedAuditLogs.length) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      logError('Bulk impact upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateImpactDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );

      await impactRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Impact Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Impact', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Impact with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Impact');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ImpactListDto>> {
    try {
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );
      const query = await impactRepository
        .createQueryBuilder('impact')
        .select([
          'impact.id',
          'impact.name',
          'impact.description',
          'impact.reference_id',
          'impact.is_active',
        ])
        .orderBy('impact.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `impact.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<ImpactEntity>(
        query,
        queryParam,
        'impact',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(ImpactListDto, list, {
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
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );

      const query = await impactRepository
        .createQueryBuilder('impact')
        .select(['impact.id', 'impact.name'])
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
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );
      const impactExists = await impactRepository
        .createQueryBuilder('impact')
        .leftJoinAndSelect('impact.created', 'created')
        .leftJoinAndSelect('impact.updated', 'updated')
        .select([
          'impact',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('impact.id = :id', { id })
        .getOne();

      if (!impactExists) {
        throw new NotFoundException('Impact does not exist');
      }
      return {
        data: plainToInstance(ImpactDto, impactExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Impact with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Impact');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateImpactDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );
      const result = await impactRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Impact does not exist');
      }
      return {
        message: 'Impact Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Impact with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Impact with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Impact');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );
      const result = await impactRepository.update(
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
      const impactRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ImpactEntity,
      );
      const result = await impactRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Impact does not exist or already deleted');
      }
      return { message: 'Impact deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Impact with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete Impact');
    }
  }
}
