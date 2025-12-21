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
import { MasterListService } from './master-list.service';
import { CreateMasterListDto } from './dto/create-master-list.dto';
import { MasterListListDto } from './dto/master-list-list.dto';
import { UpdateMasterListDto } from './dto/update-master-list.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';

@ApiTags('master-list')
@Controller({ path: 'master-list' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class MasterListController {
  constructor(private readonly masterListService: MasterListService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateMasterListDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.masterListService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<MasterListListDto>> {
    return await this.masterListService.getAll(tenantConnection, queryParam);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.masterListService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateMasterListDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.masterListService.update(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }

  @Patch('toggle-status')
  async toggleStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Body() ids: StatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return this.masterListService.toggleStatus(tenantConnection, ids, user);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.masterListService.softDelete(tenantConnection, id);
  }
}
