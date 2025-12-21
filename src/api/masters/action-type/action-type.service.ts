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
import { CreateActionTypeDto } from './dto/create-action-type.dto';
import { ActionTypeEntity } from './entities/action-type.entity';
import { ActionTypeListDto } from './dto/action-type-list.dto';
import { ActionTypeDto } from './dto/action-type.dto';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { ActionTypeBulkUploadRowDto } from './dto/action-type-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class ActionTypeService {
  private readonly logger = new Logger(ActionTypeService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-action-type')
    private readonly actionTypeQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadActionType(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: ActionTypeBulkUploadRowDto[],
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
      await this.actionTypeQueue.add('bulk-upload-action-type', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk action type upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkActionTypeRows(
    tenantConnection: DataSource,
    rows: ActionTypeBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    try {
      const actionTypeRepository =
        queryRunner.manager.getRepository(ActionTypeEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await actionTypeRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Action Type',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Action Type "${name}" already exists.`,
              });

              continue;
            }

            await actionTypeRepository.insert({
              ...rest,
              created: { id: user.id },
            });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Action Type',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Action Type "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await actionTypeRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Action Type',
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
      logError('Bulk action type upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateActionTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );

      await actionTypeRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Action Type Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New ActionType', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException(
          'Action Type with this name already exists',
        );
      }

      throw new InternalServerErrorException('Failed to create Action Type');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<ActionTypeListDto>> {
    try {
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );
      const query = await actionTypeRepository
        .createQueryBuilder('action_type')
        .select([
          'action_type.id',
          'action_type.name',
          'action_type.description',
          'action_type.reference_id',
          'action_type.is_active',
        ])
        .orderBy('action_type.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `action_type.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<ActionTypeEntity>(
        query,
        queryParam,
        'action_type',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(ActionTypeListDto, list, {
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
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );

      const query = await actionTypeRepository
        .createQueryBuilder('action_type')
        .select(['action_type.id', 'action_type.name'])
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
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );
      const actionTypeExists = await actionTypeRepository
        .createQueryBuilder('action_type')
        .leftJoinAndSelect('action_type.created', 'created')
        .leftJoinAndSelect('action_type.updated', 'updated')
        .select([
          'action_type',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('actionType.id = :id', { id })
        .getOne();

      if (!actionTypeExists) {
        throw new NotFoundException('Action Type does not exist');
      }
      return {
        data: plainToInstance(ActionTypeDto, actionTypeExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Action Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Action Type');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: CreateActionTypeDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );
      const result = await actionTypeRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Action Type does not exist');
      }
      return {
        message: 'Action Type Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Action Type with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('ActionType with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update actionType');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );
      const result = await actionTypeRepository.update(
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
      const actionTypeRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        ActionTypeEntity,
      );
      const result = await actionTypeRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException(
          'Action Type does not exist or already deleted',
        );
      }
      return { message: 'Action Type deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Action Type with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete Action Type');
    }
  }
}
