import {
  Controller,
  Get,
  UseGuards,
  Query,
  Param,
  ParseUUIDPipe,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { BulkUploadSummaryLogService } from './bulk-upload-summary-log.service';
import { BulkUploadQueryParamDto } from './dto/bulk-upload-query-param.dto';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { BulkUploadSummaryLogListDto } from './dto/bulk-upload-summary-log-list.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { Uuid } from 'src/common/types/common.type';
import { SummaryLogDetailDto } from './dto/summary-log-detail.dto';

@ApiTags('bulk-upload-summary-logs')
@Controller('bulk-upload-summary-logs')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class BulkUploadSummaryLogController {
  constructor(
    private readonly bulkUploadSummaryLogService: BulkUploadSummaryLogService,
  ) {}

  @ApiResponse({ type: BulkUploadSummaryLogListDto })
  @Get()
  async getSummmaryLogs(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: BulkUploadQueryParamDto,
  ): Promise<OffsetPaginatedDto<BulkUploadSummaryLogListDto>> {
    return await this.bulkUploadSummaryLogService.getSummmaryLogs(
      tenantConnection,
      queryParam,
    );
  }

  @ApiResponse({ type: SummaryLogDetailDto })
  @Get('detail/:bulkSummaryLogId')
  async getSummmaryLogDetail(
    @TenantConnection() tenantConnection: DataSource,
    @Param('bulkSummaryLogId', ParseUUIDPipe) bulkSummaryLogId: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.bulkUploadSummaryLogService.getSummmaryLogDetail(
      tenantConnection,
      bulkSummaryLogId,
    );
  }
}
