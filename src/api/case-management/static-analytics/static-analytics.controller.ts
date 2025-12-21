import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { StaticUserAnalyticsService } from './static-user-analytics.service';
import { User } from 'src/utils/decorators/user.decorator';
import { StaticAnalyticsQueryOptionsDto } from './dto/static-analytics-query-params.dto';
import { StaticEntityAnalyticsService } from './static-entity-analytics.service';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@ApiTags('analytics')
@Controller({ path: 'analytics' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class StaticAnalyticsController {
  constructor(
    private readonly staticUserAnalyticsService: StaticUserAnalyticsService,
    private readonly staticEntityAnalyticsService: StaticEntityAnalyticsService,
  ) {}

  @Get('awaiting-my-action/count')
  async getAwaitingMyAction(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.awaitingMyActionCases(
      tenantConnection,
      user,
    );
  }

  @Get('my-active/count')
  async getMyActiveCasesCount(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.myActiveCasesCount(
      tenantConnection,
      user,
    );
  }

  @Get('awaiting-my-action/action-pending')
  async getAwaitingMyActionWise(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.awaitingMyActionWise(
      tenantConnection,
      user,
    );
  }

  @Get('my-active/case-status')
  async getMyActiveCasesStatusWise(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.myActiveCasesStatusWise(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('my-active/group')
  async getMyActiveCasesGroupWise(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.myActiveCasesGroupWise(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('my-active/internal-status')
  async getMyActiveCasesInternalStatusWise(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticUserAnalyticsService.myActiveCasesInternalStatusWise(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('entity/case-status')
  async getEntityCasesStatusWise(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticEntityAnalyticsService.entityCasesStatusWise(
      tenantConnection,
      queryParam,
      user,
    );
  }

  @Get('entity/internal-status')
  async getEntityCasesInternalStatusWise(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: StaticAnalyticsQueryOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.staticEntityAnalyticsService.entityCasesInternalStatusWise(
      tenantConnection,
      queryParam,
      user,
    );
  }
}
