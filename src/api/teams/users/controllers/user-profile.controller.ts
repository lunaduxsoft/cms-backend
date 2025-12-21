import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { UserUtilsService } from '../services/users-utils.service';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { User } from 'src/utils/decorators/user.decorator';
import { DataSource } from 'typeorm';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { MinimalUserDto } from '../dto/minimal-user.dto';
import { JwtAuthenticationGuard } from 'src/api/auth/guards/jwt-authentication.guard';
import { TenantAuthGuard } from 'src/api/multi-tenancy/guards/tenant.guard';

@Controller()
@UseGuards(TenantAuthGuard, JwtAuthenticationGuard)
export class UserProfileController {
  constructor(private readonly userUtilsService: UserUtilsService) {}

  @Get('/my-profile')
  async getMyProfile(
    @TenantConnection() tenantConnection: DataSource,
    @User() userContext: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.userUtilsService.getMyProfile(
      tenantConnection,
      userContext,
    );
  }

  @Put('change-password')
  async changePassword(
    @TenantConnection() tenantConnection: DataSource,
    @Body() changePassword: ChangePasswordDto,
    @User() userContext: MinimalUserDto,
  ): Promise<CommonResponseDto> {
    return await this.userUtilsService.changePassword(
      tenantConnection,
      changePassword,
      userContext,
    );
  }
}
