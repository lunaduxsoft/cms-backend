import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Query,
  UseGuards,
} from '@nestjs/common';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiTags } from '@nestjs/swagger';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { Uuid } from 'src/common/types/common.type';
import { RequestDocumentAuditTrailService } from './request-document-audit-trail.service';
import { RequestDocumentAuditTraliListDto } from './dto/request-document-audit-trail-list.dto';

@ApiTags('request-document-audit-trail')
@Controller({ path: 'request-document-audit-trail' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RequestDocumentAuditTrailController {
  constructor(
    private readonly requestDocumentAuditTrailService: RequestDocumentAuditTrailService,
  ) {}

  @Get(':requestId')
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('requestId', ParseUUIDPipe) requestId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<RequestDocumentAuditTraliListDto>> {
    return await this.requestDocumentAuditTrailService.getAllRequestDocumentLogs(
      tenantConnection,
      requestId,
      queryParam,
    );
  }
}
