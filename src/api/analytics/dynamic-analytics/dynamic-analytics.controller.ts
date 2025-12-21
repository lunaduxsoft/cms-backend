import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { ApiParam, ApiTags } from '@nestjs/swagger';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { DynamicAnalyticsService } from '../dynamic-analytics/dynamic-analytics.service';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';

@ApiTags('analytics')
@Controller({ path: 'analytics' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class DynamicAnalyticsController {
  constructor(
    private readonly dynamicAnalyticsService: DynamicAnalyticsService,
  ) {}

  @Get()
  async getAll(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.dynamicAnalyticsService.getAllAnalyticsComponents(
      tenantConnection,
    );
  }

  @Put('/reorder')
  async reorderComponents(
    @TenantConnection() tenantConnection: DataSource,
    @Body() reOrderComponent: CommonReorderDto,
  ) {
    return await this.dynamicAnalyticsService.reorderComponents(
      tenantConnection,
      reOrderComponent,
    );
  }
}
