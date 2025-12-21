import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { Uuid } from 'src/common/types/common.type';
import { CreateReportDto } from './dto/create-report.dto';
import { UpdateReportDto } from './dto/update-report.dto';
import { ReportService } from './report.service';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@ApiTags('report')
@Controller({ path: 'report' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class ReportController {
  constructor(private readonly reportService: ReportService) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createReport: CreateReportDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.reportService.create(
      tenantConnection,
      createReport,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<any> {
    return await this.reportService.getAll(queryParams, tenantConnection);
  }

  @Get(':id')
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) reportId: Uuid,
  ): Promise<any> {
    return await this.reportService.getById(tenantConnection, reportId);
  }

  @Put(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateReport: UpdateReportDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.reportService.update(
      tenantConnection,
      id,
      updateReport,
      user,
    );
  }

  @Delete(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async softDelete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.reportService.softDelete(tenantConnection, id);
  }

  @Get('filters/metadata')
  async getFilters(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<any> {
    return await this.reportService.getFilters(tenantConnection);
  }

  @Post('generate/:id')
  async generate(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @Param('id', ParseUUIDPipe) reportId: Uuid,
    @User() user: MinimalUserDto,
  ): Promise<any> {
    return await this.reportService.generateAsync(
      tenantConnection,
      tenantSchema,
      reportId,
      user,
    );
  }

  @Get('history/list/:id')
  async getHistory(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) reportId: Uuid,
    @Query() queryParams: QueryParamOptionsDto,
  ): Promise<any> {
    return await this.reportService.getHistory(
      queryParams,
      tenantConnection,
      reportId,
    );
  }

  @Get('status/:id')
  async getStatus(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) logId: Uuid,
  ): Promise<any> {
    return await this.reportService.getGenerationStatus(
      tenantConnection,
      logId,
    );
  }

  @Get('download/:id')
  async downloadReport(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) logId: Uuid,
  ): Promise<any> {
    return await this.reportService.download(tenantConnection, logId);
  }
}
