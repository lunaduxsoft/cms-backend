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
  UseGuards,
} from '@nestjs/common';
import { Uuid } from 'src/common/types/common.type';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { TimezoneService } from './timezone.service';
import { TimezoneListDto } from './dto/timezone-list.dto';
import { CreateTimezoneDto } from './dto/create-timezone.dto';
import { UpdateTimezoneDto } from './dto/update-timezone.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('timezone')
@Controller({ path: 'timezone' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class TimezoneController {
  constructor(private readonly timezoneService: TimezoneService) {}

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() timezone: CreateTimezoneDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.timezoneService.create(tenantConnection, timezone, user);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<TimezoneListDto>> {
    return await this.timezoneService.getAll(tenantConnection, queryParam);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.timezoneService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() timezone: UpdateTimezoneDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.timezoneService.update(
      tenantConnection,
      id,
      timezone,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.timezoneService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.timezoneService.softDelete(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.timezoneService.getTimezoneDropdown(tenantConnection);
  }
}
