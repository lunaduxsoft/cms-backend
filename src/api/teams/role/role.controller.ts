import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Put,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { RoleService } from './role.service';
import { CreateRoleDto } from './dto/create-role.dto';
import { Uuid } from 'src/common/types/common.type';
import { UpdateRoleDto } from './dto/update-role.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { RoleListDto } from './dto/role-list.dto';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { RoleBulkUploadRowDto } from './dto/role-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('role')
@Controller({ path: 'role' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Permissions(PermissionKey.TEAMS_ROLES_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadRole(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(RoleBulkUploadRowDto))
    validated: ValidatedExcelResultDto<RoleBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.roleService.bulkUploadRole(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.TEAMS_ROLES_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createRole: CreateRoleDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.roleService.create(tenantConnection, createRole, user);
  }

  @Permissions(PermissionKey.TEAMS_ROLES_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RoleListDto>> {
    return await this.roleService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.roleService.getDropdown(tenantConnection);
  }

  @Permissions(PermissionKey.TEAMS_ROLES_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.roleService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.TEAMS_ROLES_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateRole: UpdateRoleDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.roleService.update(
      tenantConnection,
      id,
      updateRole,
      user,
    );
  }

  @Permissions(PermissionKey.TEAMS_ROLES_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.roleService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.TEAMS_ROLES_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.roleService.softDelete(tenantConnection, id);
  }
}
