import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CreateKPIAnalyticsComponentDto } from './dto/create-kpi-component.dto';
import { KPIAnalyticsService } from './services/kpi-analytics.service';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { DynamicAnalyticsService } from '../dynamic-analytics/dynamic-analytics.service';

@ApiTags('analytics/kpi')
@Controller({ path: 'analytics/kpi' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class KPIAnalyticsController {
  constructor(
    private readonly dynamicAnalyticsService: DynamicAnalyticsService,
    private readonly kpiAnalyticsService: KPIAnalyticsService,
  ) {}

  @Post()
  async createKpi(
    @TenantConnection() tenantConnection: DataSource,
    @Body() crateKpiComponent: CreateKPIAnalyticsComponentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.kpiAnalyticsService.createKPIComponent(
      tenantConnection,
      crateKpiComponent,
      user,
    );
  }

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.dynamicAnalyticsService.getAllAnalyticsComponents(
      tenantConnection,
    );
  }

  @Get('/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async getById(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.kpiAnalyticsService.getById(tenantConnection, id);
  }

  @Get('/id/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async getKpiAnalytics(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.kpiAnalyticsService.computeKpiAnalytics(
      tenantConnection,
      id,
    );
  }

  // @Delete('/:id')
  // @ApiParam({ name: 'id', type: 'String' })
  // async delete(
  //   @TenantConnection() tenantConnection: DataSource,
  //   @Param('id', ParseUUIDPipe) id: Uuid,
  // ): Promise<CommonResponseDto> {
  //   return await this.kpiAnalyticsService.delete(
  //     tenantConnection,
  //     id,
  //   );
  // }

  //   @Put(':id')
  //   @ApiParam({ name: 'id', type: 'String' })
  //   async update(
  //     @TenantConnection() tenantConnection: DataSource,
  //     @Param('id', ParseUUIDPipe) id: Uuid,
  //     @Body() updateRole: UpdateRoleDto,
  //     @User() user: MinimalUserDto,
  //   ): Promise<CommonResponseDto> {
  //     return await this.roleService.update(
  //       tenantConnection,
  //       id,
  //       updateRole,
  //       user,
  //     );
  //   }

  //   @Delete(':id')
  //   @ApiParam({ name: 'id', type: 'String' })
  //   async softDelete(
  //     @TenantConnection() tenantConnection: DataSource,
  //     @Param('id', ParseUUIDPipe) id: Uuid,
  //   ): Promise<CommonResponseDto> {
  //     return this.roleService.softDelete(tenantConnection, id);
  //   }
}
