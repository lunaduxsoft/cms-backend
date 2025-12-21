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
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CaseSubStatusService } from './case-sub-status.service';
import { CreateCaseSubStatusDto } from './dto/create-case-sub-status.dto';
import { CaseSubStatusListDto } from './dto/case-sub-status-list.dto';
import { UpdateCaseSubStatusDto } from './dto/update-case-sub-status.dto';

@ApiTags('sub-status')
@Controller({ path: 'sub-status' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class CaseSubStatusController {
  constructor(private readonly caseSubStatusService: CaseSubStatusService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateCaseSubStatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseSubStatusService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseSubStatusListDto>> {
    return await this.caseSubStatusService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/:caseStatusId')
  async getSubStatusDropdownForCaseStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseStatusId', ParseUUIDPipe) caseStatusId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseSubStatusService.getSubStatusDropdownForCaseStatus(
      tenantConnection,
      caseStatusId,
    );
  }

  @Get('dropdown/list')
  async getSubStatusDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.caseSubStatusService.getSubStatusDropdown(
      tenantConnection,
    );
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.caseSubStatusService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateCaseSubStatusDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.caseSubStatusService.update(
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
    return this.caseSubStatusService.toggleStatus(tenantConnection, ids, user);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.caseSubStatusService.softDelete(tenantConnection, id);
  }
}
