import { Body, Controller, Get, Post, Put, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { User } from 'src/utils/decorators/user.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { NoticeConfigurationService } from './notice-configuration.service';
import { CreateNoticeConfigurationDto } from './dto/create-notice-configuration.dto';
import { UpdateNoticeConfigurationDto } from './dto/update-notice-configuration.dto';
import { Permissions } from 'src/api/rbac/decorators/permissions.decorator';
import { PermissionKey } from 'src/constants/enums/permission.enums';
import { RbacGuard } from 'src/api/rbac/guards/rbac.guard';

@ApiTags('notice/configuration')
@Controller({ path: 'notice/configuration' })
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard, RbacGuard)
export class NoticeConfigurationController {
  constructor(
    private readonly noticeConfigurationService: NoticeConfigurationService,
  ) {}

  @Permissions(PermissionKey.MODULES_NOTICE_CONFIGURATION)
  @Post()
  async create(
    @TenantConnection() tenantConnection: DataSource,
    @Body() createData: CreateNoticeConfigurationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeConfigurationService.create(
      tenantConnection,
      createData,
      user,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_CONFIGURATION)
  @Get()
  async getNoticeConfiguration(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.noticeConfigurationService.getNoticeConfiguration(
      tenantConnection,
    );
  }

  @Permissions(PermissionKey.MODULES_NOTICE_CONFIGURATION)
  @Put()
  async update(
    @TenantConnection() tenantConnection: DataSource,
    @Body() updateData: UpdateNoticeConfigurationDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.noticeConfigurationService.update(
      tenantConnection,
      updateData,
      user,
    );
  }
}
