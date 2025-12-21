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
import { ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { InvestigationConfigurationService } from './investigation-configuration.service';
import { CreateInvestigationConfigurationDto } from './dto/create-investigation-configuration.dto';
import { UpdateInvestigationConfigurationDto } from './dto/update-investigation-configuration.dto';
import { Uuid } from 'src/common/types/common.type';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('investigation/configuration')
@Controller({ path: 'investigation/configuration' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class InvestigationConfigurationController {
  constructor(
    private readonly investigationConfigurationService: InvestigationConfigurationService,
  ) {}

  @Permissions(PermissionKey.MODULES_INVESTIGATION_CONFIGURATION)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateInvestigationConfigurationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationConfigurationService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Get()
  async getInvestigationConfiguration(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.investigationConfigurationService.getInvestigationConfiguration(
      tenantConnection,
    );
  }

  @Permissions(PermissionKey.MODULES_INVESTIGATION_CONFIGURATION)
  @Put(':id')
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Param('id', ParseUUIDPipe) id: Uuid,
    @Body() updateData: UpdateInvestigationConfigurationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.investigationConfigurationService.update(
      tenantConnection,
      id,
      updateData,
      user,
    );
  }
}
