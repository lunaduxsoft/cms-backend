import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { CreateChartsAnalyticsComponentDto } from './dto/create-charts-component.dto';
import { ChartsAnalyticsService } from './services/charts-analytics.service';
import { Uuid } from 'src/common/types/common.type';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { DynamicAnalyticsService } from '../dynamic-analytics/dynamic-analytics.service';

@ApiTags('analytics/charts')
@Controller({ path: 'analytics/charts' })
@UseGuards(JwtAuthenticationGuard)
@UseGuards(TenantAuthGuard)
export class ChartsAnalyticsController {
  constructor(
    private readonly dynamicAnalyticsService: DynamicAnalyticsService,
    private readonly chartsAnalyticsService: ChartsAnalyticsService,
  ) {}

  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createChartsComponent: CreateChartsAnalyticsComponentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.chartsAnalyticsService.create(
      tenantConnection,
      createChartsComponent,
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
    return await this.chartsAnalyticsService.getById(tenantConnection, id);
  }

  @Put('/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateChartsComponent: CreateChartsAnalyticsComponentDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.chartsAnalyticsService.update(
      tenantConnection,
      id,
      updateChartsComponent,
      user,
    );
  }

  @Delete('/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async delete(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.chartsAnalyticsService.delete(tenantConnection, id);
  }

  @Get('/id/:id')
  @ApiParam({ name: 'id', type: 'String' })
  async getChartsAnalytics(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
  ): Promise<CommonResponseDto> {
    return await this.chartsAnalyticsService.computeChartsAnalytics(
      tenantConnection,
      id,
    );
  }
}
