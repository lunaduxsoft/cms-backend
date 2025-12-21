import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { StaticAnalyticsQueryOptionsDto } from './dto/static-analytics-query-params.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { RequestStaticAnalyticsService } from './services/static-analytics.service';

@ApiTags('requests/analytics')
@Controller({ path: 'requests/analytics' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RequestStaticAnalyticsController {
  constructor(
    private readonly staticAnalyticsService: RequestStaticAnalyticsService,
  ) {}

  @Get('unsubmitted/count')
  async getUnsubmittedCount(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.unsubmitted(
      tenantConnection,
      queryParam,
    );
  }

  @Get('awaiting-approval/count')
  async getAwaitingApprovalCount(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.awaitingApproval(
      tenantConnection,
      queryParam,
    );
  }

  @Get('pending-my-approval/count')
  async getPendingMyApproval(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.pendingMyApproval(
      tenantConnection,
      queryParam,
    );
  }

  @Get('approved/count')
  async getApproved(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.approved(
      tenantConnection,
      queryParam,
    );
  }

  @Get('request-types')
  async formTypeBreakup(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.formTypeBreakup(
      tenantConnection,
      queryParam,
    );
  }

  @Get('statuses')
  async statusWiseBreakup(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
  ): Promise<CommonResponseDto> {
    return await this.staticAnalyticsService.statusWiseBreakup(
      tenantConnection,
      queryParam,
    );
  }
}
