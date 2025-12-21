import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { EmailLogListDto } from './dto/email-log-list.dto';
import { EmailLogDto } from './dto/email-log.dto';
import { Uuid } from 'src/common/types/common.type';
import { EmailLogService } from './email-log.service';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';

@ApiTags('email-logs')
@Controller({ path: 'email-logs' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class EmailLogController {
  constructor(private readonly emailLogService: EmailLogService) {}

  @Get()
  async getEmailLogs(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<EmailLogListDto>> {
    return await this.emailLogService.getEmailLogs(
      tenantConnection,
      queryParam,
    );
  }

  @Get(':id')
  @ApiParam({ name: 'id', type: 'String' })
  async getEmailLogById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<{ data: EmailLogDto }> {
    return await this.emailLogService.getEmailLogById(tenantConnection, id);
  }
}
