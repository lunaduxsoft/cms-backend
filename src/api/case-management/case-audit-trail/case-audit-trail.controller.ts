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
  Req,
  UseGuards,
} from '@nestjs/common';
import { OffsetPaginatedDto } from 'src/common/dto/pagination-param/paginated.dto';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CaseAuditTrailService } from './case-audit-trail.service';
import { CaseAuditTraliListDto } from './dto/case-audit-trail-list.dto';
import { Uuid } from 'src/common/types/common.type';

@ApiTags('case-audit-trail')
@Controller({ path: 'case-audit-trail' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class CaseAuditTrailController {
  constructor(private readonly caseAuditTrailService: CaseAuditTrailService) {}

  @ApiResponse({ type: CaseAuditTraliListDto })
  @Get(':caseId')
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
    @Param('caseId', ParseUUIDPipe) caseId: Uuid,
    @Query() queryParam: QueryParamOptionsDto,
  ): Promise<OffsetPaginatedDto<CaseAuditTraliListDto>> {
    return await this.caseAuditTrailService.getAllCaseLogs(
      tenantConnection,
      caseId,
      queryParam,
    );
  }
}
