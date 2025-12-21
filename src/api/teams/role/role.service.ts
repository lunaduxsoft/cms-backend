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
import { CreateRoleDto } from './dto/create-role.dto';
import { UpdateRoleDto } from './dto/update-role.dto';
import { Uuid } from 'src/common/types/common.type';
import { RoleDto } from './dto/role.dto';
import { plainToInstance } from 'class-transformer';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { RoleListDto } from './dto/role-list.dto';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { RoleEntity } from './entities/role.entity';
import { applyPaginationAndColumns } from 'src/utils/offset-pagination';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { RoleBulkUploadRowDto } from './dto/role-bulk-upload.dto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ExcelRowAuditLogErrorDto } from 'src/common/dto/validated-excel-result.dto';
import { BulkUploadAuditLogService } from 'src/api/bulk-upload-audit/bulk-upload-audit-log/bulk-upload-audit-log.service';
import { MinimalObjectDto } from 'src/common/dto/minimal-object.dto';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PermissionService } from 'src/api/teams/permission/permission.service';
import { RolePermissionEntity } from 'src/api/teams/permission/entities/role-permission.entity';

@Injectable()
export class RoleService {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    @InjectQueue('bulk-upload-role')
    private readonly roleQueue: Queue,
    private readonly bulkUploadAuditLogService: BulkUploadAuditLogService,
    private readonly permissionService: PermissionService,
  ) {}

  async bulkUploadRole(
    tenantConnection: DataSource,
    tenantSchema: string,
    validRows: RoleBulkUploadRowDto[],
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

      await this.roleQueue.add('bulk-upload-role', {
        tenantSchema,
        rows: validRows,
        user,
      });

      return {
        message: `Bulk upload initiated. Valid rows queued: ${validRows.length}, Errors: ${invalidRows.length}`,
      };
    } catch (error) {
      logError('Failed to queue bulk role upload', this.logger, error);
      throw new InternalServerErrorException(
        'Failed to queue bulk upload. Please try again.',
      );
    }
  }

  async processBulkRoleRows(
    tenantConnection: DataSource,
    rows: RoleBulkUploadRowDto[],
    user: MinimalUserDto,
  ): Promise<void> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    const failedAuditLogs: ExcelRowAuditLogErrorDto[] = [];

    try {
      const rolesRepository = queryRunner.manager.getRepository(RoleEntity);

      for (const row of rows) {
        const { action_type, name, master_name, rowNumber, ...rest } = row;
        try {
          const existing = await rolesRepository.findOne({
            where: { name },
            select: ['id'],
          });

          if (action_type === 'INSERT') {
            if (existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Role',
                rowNumber: rowNumber, // +2 if header starts from row 1
                // rowData: row,
                errorMessage: `Role "${name}" already exists.`,
              });
              continue;
            }

            await rolesRepository.insert({ ...rest, created: { id: user.id } });
          } else if (action_type === 'UPDATE') {
            if (!existing) {
              failedAuditLogs.push({
                entityType: master_name || 'Role',
                rowNumber: row.rowNumber,
                // rowData: row,
                errorMessage: `Role "${name}" does not exist, so couldnt be updated.`,
              });
              continue;
            }
            await rolesRepository.update(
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
        } catch (err) {
          // Capture specific row failure for auditing
          failedAuditLogs.push({
            entityType: master_name || 'Role',
            rowNumber: rowNumber || -1,
            // rowData: row,
            errorMessage: err.message || 'Unknown error',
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
      logError('Bulk role upload from queue failed', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Bulk operation failed');
    } finally {
      await queryRunner.release();
    }
  }

  async create(
    tenantConnection: DataSource,
    createData: CreateRoleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const roleRepository = queryRunner.manager.getRepository(RoleEntity);

      const { permissions, ...restCreateData } = createData;
      const roleResult = await roleRepository.insert({
        ...restCreateData,
        created: { id: user.id },
      });

      await this.permissionService.assignPermissionsToRole(
        queryRunner.manager,
        roleResult.identifiers[0].id,
        permissions,
      );

      await queryRunner.commitTransaction();
      return {
        message: 'Role Created Successfully',
      };
    } catch (error) {
      logError('Error Creating New Role', this.logger, error);
      await queryRunner.rollbackTransaction();
      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Role with this name already exists');
      }

      throw new InternalServerErrorException('Failed to Create Role');
    } finally {
      await queryRunner.release();
    }
  }

  async getAll(
    tenantConnection: DataSource,
    queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RoleListDto>> {
    try {
      const roleRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RoleEntity,
      );
      const query = await roleRepository
        .createQueryBuilder('role')
        .select([
          'role.id',
          'role.name',
          'role.description',
          'role.reference_id',
          'role.is_active',
        ])
        .orderBy('role.is_active', 'DESC')
        .addOrderBy('role.created_at', 'DESC');

      if (queryParam.q) {
        const searchFields = ['name', 'description', 'reference_id']; // Add all searchable string columns
        const searchQuery = searchFields
          .map((field) => `role.${field} ILIKE :q`)
          .join(' OR ');

        query.andWhere(`(${searchQuery})`, { q: `%${queryParam.q}%` });
      }

      const [list, metaDto] = await applyPaginationAndColumns<RoleEntity>(
        query,
        queryParam,
        'role',
        {
          skipCount: false,
          takeAll: false,
        },
      );

      return new OffsetPaginatedDto(
        plainToInstance(RoleListDto, list, { excludeExtraneousValues: true }),
        metaDto,
      );
    } catch (error) {
      this.logger.error('Error fetching records', error);
      throw new InternalServerErrorException('Failed to retrieve records');
    }
  }

  async getDropdown(tenantConnection: DataSource): Promise<CommonResponseDto> {
    try {
      const roleRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RoleEntity,
      );

      const query = await roleRepository
        .createQueryBuilder('role')
        .select(['role.id', 'role.name'])
        .where('role.is_active = true')
        .orderBy('role.created_at', 'DESC')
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
      const roleRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RoleEntity,
      );
      const roleExists = await roleRepository
        .createQueryBuilder('role')
        .leftJoinAndSelect('role.rolePermissions', 'rolePermissions')
        .leftJoinAndSelect('rolePermissions.permission', 'permission')
        .leftJoinAndSelect(
          'rolePermissions.rolePermissionConstraints',
          'rolePermissionConstraints',
        )
        .leftJoinAndSelect('role.created', 'created')
        .leftJoinAndSelect('role.updated', 'updated')
        .select([
          'role',
          'rolePermissions.id',
          'permission.parent',
          'permission.child',
          'permission.type',
          'permission.key',
          'permission.is_dynamic',
          'rolePermissionConstraints.constraint_type',
          'rolePermissionConstraints.value',
          'created.id',
          'created.first_name',
          'created.middle_name',
          'created.last_name',
          'updated.id',
          'updated.first_name',
          'updated.middle_name',
          'updated.last_name',
        ])
        .where('role.id = :id', { id })
        .getOne();

      if (!roleExists) {
        throw new NotFoundException('Role does not exist');
      }
      return {
        data: plainToInstance(RoleDto, roleExists, {
          excludeExtraneousValues: true,
        }),
      };
    } catch (error) {
      this.logger.error(`Error Fetching Role with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retreive role');
    }
  }

  async update(
    tenantConnection: DataSource,
    roleId: Uuid,
    updateData: UpdateRoleDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const queryRunner = tenantConnection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();
    try {
      const roleRepository = queryRunner.manager.getRepository(RoleEntity);
      const rolePermissionRepository =
        queryRunner.manager.getRepository(RolePermissionEntity);

      const { permissions, ...restUpdateData } = updateData;

      const roleUpdate = await roleRepository.update(roleId, {
        ...restUpdateData,
        updated: { id: user.id },
      });

      if (roleUpdate.affected === 0) {
        throw new NotFoundException('Role does not exist');
      }

      if (permissions && permissions !== undefined) {
        await rolePermissionRepository.delete({
          role_id: roleId,
        });

        await this.permissionService.assignPermissionsToRole(
          queryRunner.manager,
          roleId,
          permissions,
        );
      }

      await queryRunner.commitTransaction();

      return {
        message: 'Role Updated Successfully',
      };
    } catch (error) {
      logError('Error Updating Role', this.logger, error);
      await queryRunner.rollbackTransaction();

      if (error.code === '23505' || error.detail.includes('name')) {
        throw new ConflictException('Role with this name already exists');
      }
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to update role');
    } finally {
      await queryRunner.release();
    }
  }

  async toggleStatus(
    tenantConnection: DataSource,
    updateIDs: StatusDto,
    user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    try {
      const roleRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RoleEntity,
      );
      const result = await roleRepository.update(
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
      const roleRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        RoleEntity,
      );
      const result = await roleRepository.softDelete(id);

      if (result.affected === 0) {
        throw new NotFoundException('Role does not exist or already deleted');
      }
      return { message: 'Role deleted successfully' };
    } catch (error) {
      this.logger.error(`Error Deleting Role with ID ${id}`, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to soft delete role');
    }
  }
}
