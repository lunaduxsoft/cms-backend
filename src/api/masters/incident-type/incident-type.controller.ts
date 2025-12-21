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
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { StatusDto } from 'src/common/dto/toggle-status.dto';
import { IncidentTypeService } from './incident-type.service';
import { CreateIncidentTypeDto } from './dto/create-incident-type.dto';
import { IncidentTypeListDto } from './dto/incident-type-list.dto';
import { UpdateIncidentTypeDto } from './dto/update-incident-type.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { FileInterceptor } from '@nestjs/platform-express';
import { ExcelRowsPipe } from 'src/common/pipes/excel-rows.pipe';
import { IncidentTypeBulkUploadRowDto } from './dto/incident-type-bulk-upload.dto';
import { ValidatedExcelResultDto } from 'src/common/dto/validated-excel-result.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';

@ApiTags('incident-type')
@Controller({ path: 'incident-type' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class IncidentTypeController {
  constructor(private readonly incidentTypeService: IncidentTypeService) {}

  @Post('bulk-upload')
  @UseInterceptors(FileInterceptor('file'))
  async bulkUploadIncidentType(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @UploadedFile(new ExcelRowsPipe(IncidentTypeBulkUploadRowDto))
    validated: ValidatedExcelResultDto<IncidentTypeBulkUploadRowDto>,
    @User() user: MinimalUserDto,
  ) {
    await this.incidentTypeService.bulkUploadIncidentType(
      tenantConnection,
      tenantSchema,
      validated.validRows,
      validated.invalidRows,
      user,
    );
  }

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateIncidentTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.incidentTypeService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<IncidentTypeListDto>> {
    return await this.incidentTypeService.getAll(tenantConnection, queryParam);
  }

  @Get('dropdown/list')
  async getDropdown(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.incidentTypeService.getDropdown(tenantConnection);
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.incidentTypeService.getById(tenantConnection, id);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateIncidentTypeDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.incidentTypeService.update(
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
    return this.incidentTypeService.toggleStatus(tenantConnection, ids, user);
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return this.incidentTypeService.softDelete(tenantConnection, id);
  }
}
