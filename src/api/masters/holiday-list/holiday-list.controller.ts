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
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { HolidayListService } from './holiday-list.service';
import { CreateHolidayDto } from './dto/create-holiday.dto';
import { HolidayListDto } from './dto/holiday-list.dto';
import { UpdateHolidayDto } from './dto/update-holiday.dto';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';

@ApiTags('holiday-list')
@Controller({ path: 'holiday-list' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class HolidayListController {
  constructor(private readonly holidayListService: HolidayListService) {}

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateHolidayDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.holidayListService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<HolidayListDto>> {
    return await this.holidayListService.getAll(tenantConnection, queryParam);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.holidayListService.getById(tenantConnection, id);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateHolidayDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.holidayListService.update(
      tenantConnection,
      id,
      updateData,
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
    return this.holidayListService.toggleStatus(tenantConnection, ids, user);
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.holidayListService.delete(tenantConnection, id);
  }
}
