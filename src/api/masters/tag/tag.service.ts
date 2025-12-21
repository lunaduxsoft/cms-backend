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
import { CreateTagDto } from './dto/create-tag.dto';
import { TagEntity } from './entities/tag.entity';
import { TagListDto } from './dto/tag-list.dto';
import { TagDto } from './dto/tag.dto';
import { UpdateTagDto } from './dto/update-tag.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { TagBulkUploadRowDto } from './dto/tag-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';

@Injectable()
export class TagService {
  private readonly logger = new Logger(TagService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-tag')
    private readonly tagQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
  ) {}

  async bulkUploadTag(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: TagBulkUploadRowDto[],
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

      await this.tagQueue.add('bulk-upload-tag', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk tag upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkTagRows(
    tenantConnection: DataSource,
    rows: TagBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const tagRepository = queryRunner.manager.getRepository(TagEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;

        try {
          const existing = await tagRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Tag',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Tag "${name}" already exists.`,
              });

              continue;
            }

            await tagRepository.insert({ ...rest, created: { id: user.id } });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Tag',
                rowNumber: rowNumber,
                // rowData: row,
                errorMessage: `Tag "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await tagRepository.update(
              { name },
              { ...rest, updated: { id: user.id } },
            );
          } else {
            failedAuditLogs.push({
              entityType: master_name || 'Tag',
              rowNumber: rowNumber,
              // rowData: row,
              errorMessage: `Invalid action type "${action_type}".`,
            });
          }
        } catch (error) {
          failedAuditLogs.push({
            entityType: master_name || 'Tag',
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
      if (failedAuditLogs.length > 0) {
        await this.bulkUploadAuditLogService.log(
          tenantConnection,
          failedAuditLogs,
          user,
        );
      }
      logError('Bulk tag upsert from queue failed', this.logger, error);
      throw error instanceof BadRequestException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateTagDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );

      await tagRepository.insert({
        ...createData,
        created: { id: user.id },
      });

      return {
        message: 'Tag Created Successfully',
      };
    } catch (error) {
      this.logger.error('Error Creating New Tag', error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Tag with this name already exists');
      }
      throw new InternalServerErrorException('Failed to Create Tag');
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TagListDto>> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );
      const query = await tagRepository
        .createQueryBuilder('tag')
        .select([
          'tag.id',
          'tag.name',
          'tag.description',
          'tag.reference_id',
          'tag.is_active',
        ])
        .orderBy('tag.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `tag.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<TagEntity>(
        query,
        queryParam,
        'tag',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(TagListDto, list, { excludeExtraneousValues: true }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );

      const query = await tagRepository
        .createQueryBuilder('tag')
        .select(['tag.id', 'tag.name'])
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
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );
      const tagExists = await tagRepository
        .createQueryBuilder('tag')
        .leftJoinAndSelect('tag.created', 'created')
        .leftJoinAndSelect('tag.updated', 'updated')
        .select([
          'tag',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('tag.id = :id', { id })
        .getOne();

      if (!tagExists) {
        throw new NotFoundException('Tag does not exist');
      }
      return {
        data: plainToInstance(TagDto, tagExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Tag with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive tag');
    }
  }

  async update(
    tenantConnection: DataSource,
    id: Uuid,
    updateData: UpdateTagDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );
      const result = await tagRepository.update(id, {
        updated: { id: user.id },
        ...updateData,
      });
      if (result.affected === 0) {
        throw new NotFoundException('Tag does not exist');
      }
      return {
        message: 'Tag Updated Successfully',
      };
    } catch (error) {
      this.logger.error(`Error Updating Tag with ID ${id}`, error);
      if (error.code === '23505' && error.detail.includes('name')) {
        throw new ConflictException('Tag with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update tag');
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );
      const result = await tagRepository.update(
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
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Update Status');
    }
  }

  async softDelete(
    tenantConnection: DataSource,

    id: Uuid,
  ): Promise<CommonResponseDto> {
    try {
      const tagRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        TagEntity,
      );
      const result = await tagRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Tag does not exist or already deleted');
      }
      return { message: 'Tag deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Tag with ID ${id}`, error);
      if (error instanceof NotFoundException) {
        throw error;
      }
      throw new InternalServerErrorException('Failed to Soft Delete Tag');
    }
  }
}
