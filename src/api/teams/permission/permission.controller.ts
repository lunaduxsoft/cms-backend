import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { PermissionService } from './permission.service';

@ApiTags('permission')
@Controller('permission')
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}
  @Get()
  async getPermissions(
    @TenantConnection() tenantConnection: DataSource,
  ): Promise<CommonResponseDto> {
    return await this.permissionService.getPermissions(tenantConnection);
  }
}
