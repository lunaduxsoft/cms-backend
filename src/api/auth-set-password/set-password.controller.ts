import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { SetPasswordService } from './set-password.service';
import { Uuid } from 'src/common/types/common.type';
import { SetPasswordDto } from './dto/set-password.dto';
import { CommonReorderDto } from 'src/common/dto/common-reorder.dto';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Controller('set-password')
export class SetPasswordController {
  constructor(private readonly setPasswordService: SetPasswordService) {}

  @Get('validate')
  async validateInvite(
    @TenantConnection() tenantConnection: DataSource,
    @Query('token') token: string,
  ): Promise<CommonResponseDto> {
    return this.setPasswordService.validateInvite(tenantConnection, token);
  }

  @Post()
  async setPassword(
    @TenantConnection() tenantConnection: DataSource,
    @Query('id') inviteId: Uuid,
    @Body() password: SetPasswordDto,
  ): Promise<CommonResponseDto> {
    return this.setPasswordService.handleSetPassword(
      tenantConnection,
      inviteId,
      password,
    );
  }
}
