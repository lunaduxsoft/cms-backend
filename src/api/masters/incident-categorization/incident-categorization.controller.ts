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
  UploadedFile,
  UseInterceptors,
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
import { IncidentCategorizationService } from './incident-categorization.service';
import { CreateIncidentCategorizationDto } from './dto/create-incident-categorization.dto';
import { IncidentCategorizationListDto } from './dto/incident-categorization-list.dto';
import { UpdateIncidentCategorizationDto } from './dto/update-incident categorization.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { IncidentCategorizationBulkUploadRowDto } from './dto/incident-categorization-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { Permissions } from '../../rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('incident-categorization')
@Controller({ path: 'incident-categorization' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class IncidentCategorizationController {
  constructor(
    private readonly incidentCategorizationService: IncidentCategorizationService,
  ) {}

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadIncidentCategorization(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(IncidentCategorizationBulkUploadRowDto))
    validated: ValidatedExcelResultDto<IncidentCategorizationBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.incidentCategorizationService.bulkUploadIncidentCategorization(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateIncidentCategorizationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.incidentCategorizationService.create(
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
  ): Promise<OffsetPaginatedDto<IncidentCategorizationListDto>> {
    return await this.incidentCategorizationService.getAll(
      tenantConnection,
      queryParam,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_READ)
  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.incidentCategorizationService.getById(
      tenantConnection,
      id,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_WRITE)
  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateIncidentCategorizationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.incidentCategorizationService.update(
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
    return this.incidentCategorizationService.toggleStatus(
      tenantConnection,
      ids,
      user,
    );
  }

  @Permissions(PermissionKey.MASTERS_MASTER_LIST_DELETE)
  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.incidentCategorizationService.softDelete(tenantConnection, id);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.incidentCategorizationService.getDropdown(
      tenantConnection,
    );
  }
}
