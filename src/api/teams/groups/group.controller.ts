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
import { Uuid } from 'src/common/types/common.type';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { GroupService } from './group.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { GroupListDto } from './dto/group-list.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { GroupBulkUploadRowDto } from './dto/group-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('group')
@Controller({ path: 'groups' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class GroupController {
  constructor(private readonly groupService: GroupService) {}

  @Permissions(PermissionKey.TEAMS_GROUPS_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadGroup(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(GroupBulkUploadRowDto))
    validated: ValidatedExcelResultDto<GroupBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.groupService.bulkUploadGroup(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createGroup: CreateGroupDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.groupService.create(tenantConnection, createGroup, user);
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<GroupListDto>> {
    return await this.groupService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.groupService.getDropdown(tenantConnection);
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.groupService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateGroup: UpdateGroupDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.groupService.update(
      tenantConnection,
      id,
      updateGroup,
      user,
    );
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.groupService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.TEAMS_GROUPS_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.groupService.softDelete(tenantConnection, id);
  }
}
