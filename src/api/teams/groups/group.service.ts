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
import { CreateGroupDto } from './dto/create-group.dto';
import { GroupEntity } from './entities/group.entity';
import { GroupListDto } from './dto/group-list.dto';
import { GroupDto } from './dto/group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { GroupBulkUploadRowDto } from './dto/group-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class GroupService {
  private readonly logger = new Logger(GroupService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-impact')
    private readonly groupQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadGroup(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: GroupBulkUploadRowDto[],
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

      await this.groupQueue.add('bulk-upload-impact', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk group upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkGroupRows(
    tenantConnection: DataSource,
    rows: GroupBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];
    try {
      const groupRepository = queryRunner.manager.getRepository(GroupEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await groupRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Group',
                rowNumber: row.rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Group "${name}" already exists.`,
              });
              continue;
            }

            await groupRepository.insert({ ...rest, created: { id: user.id } });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Group',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Group "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await groupRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Group',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: master_name || 'Group',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: error.message || 'Unknown error',
          });
        }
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
      logError('Bulk group upsert from queue failed', this.logger, error);
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateGroupDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );

      await groupRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Group Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Group', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Group with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Group');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<GroupListDto>> {
    try {
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );
      const query = await groupRepository
        .createQueryBuilder('group')
        .leftJoinAndSelect('group.group_head', 'group_head')
        .select([
          'group.id',
          'group.name',
          'group.description',
          'group.reference_id',
          'group.is_active',
          'group.created_at',
          'group_head.first_name',
          'group_head.middle_name',
          'group_head.last_name',
        ])
        .orderBy('group.is_active', 'DESC')
        .addOrderBy('group.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `group.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<GroupEntity>(
        query,
        queryParam,
        'group',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(GroupListDto, list, { excludeExtraneousValues: true }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );

      const query = await groupRepository
        .createQueryBuilder('group')
        .select(['group.id', 'group.name'])
        .where('group.is_active = true')
        .orderBy('group.created_at', 'DESC')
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
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );
      const groupExists = await groupRepository
        .createQueryBuilder('group')
        .leftJoinAndSelect('group.group_head', 'group_head')
        .leftJoinAndSelect('group.created', 'created')
        .leftJoinAndSelect('group.updated', 'updated')
        .leftJoinAndSelect(
          'group.users',
          'users',
          'users.is_active = :isActive',
          { isActive: true },
        )
        .select([
          'group',
          'group_head.id',
          'group_head.first_name',
          'group_head.middle_name',
          'group_head.last_name',
          'users.first_name',
          'users.middle_name',
          'users.last_name',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('group.id = :id', { id })
        .getOne();

      if (!groupExists) {
        throw new NotFoundException('Group does not exist');
      }
      return {
        data: plainToInstance(GroupDto, groupExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Group with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive Group');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateGroupDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );

      const result = await groupRepository.update(id, {
        ...updateData,
        updated: { id: user.id },
      });

      if (result.affected === 0) {
        throw new NotFoundException('Group does not exist');
      }
      return {
        message: 'Group Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Group with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Group with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update Group');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );
      const result = await groupRepository.update(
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
      const groupRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        GroupEntity,
      );
      const result = await groupRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Group does not exist or already deleted');
      }
      return { message: 'Group deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Group with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete Group');
    }
  }
}
