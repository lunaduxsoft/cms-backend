import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { SystemNotificationService } from './services/system-notification.service';
import { QueryParamOptionsDto } from 'src/common/dto/pagination-param/query-param-options.dto';
import { UpdateSystemNotificationRecepientsDto } from './dto/update-system-notification-recepients.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class SystemNotificationController {
  constructor(
    private readonly systemNotificationService: SystemNotificationService,
  ) {}

  @Get('me/system-notifications')
  async getUserSystemPermissions(
    @TenantConnection() tenantConnection: DataSource,
    @Query() queryParam: QueryParamOptionsDto,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.systemNotificationService.getUserSystemPermissions(
      tenantConnection,
      queryParam,
      user.id,
    );
  }

  @Get('me/system-notifications/count')
  async getNotificationNotReadCount(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.systemNotificationService.getNotificationNotReadCount(
      tenantConnection,
      user.id,
    );
  }

  @Patch('me/system-notifications/toggle-read')
  async updateIsRead(
    @TenantConnection() tenantConnection: DataSource,
    @Body() notificationRecepients: UpdateSystemNotificationRecepientsDto,
  ): Promise<CommonResponseDto> {
    return this.systemNotificationService.updateIsRead(
      tenantConnection,
      notificationRecepients,
    );
  }
}
