import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';
import { RbacService } from './rbac.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@ApiTags()
@Controller()
@UseGuards(JwtAuthenticationGuard, TenantAuthGuard)
export class RbacController {
  constructor(private readonly rbacService: RbacService) {}

  @Get('me/permissions')
  async getUserPermissions(
    @TenantConnection() tenantConnection: DataSource,
    @User() user: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    const permissions = await this.rbacService.getUserPermissions(
      tenantConnection,
      user.id,
    );
    return { data: { permissions: permissions.map((p) => p.key) } };
  }
}
