import { Controller, Param, Post, Query } from '@nestjs/common';
import { InviteUserService } from './invite-user.service';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Controller('invite')
export class InviteUserController {
  constructor(private readonly inviteUserService: InviteUserService) {}

  @Post('resend')
  async resendInvite(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @Query('email') email: string,
  ): Promise<CommonResponseDto> {
    return await this.inviteUserService.resendInvite(
      tenantConnection,
      tenantSchema,
      email,
    );
  }
  @Post('send')
  async sendInvite(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @Query('email') email: string,
  ): Promise<CommonResponseDto> {
    return await this.inviteUserService.sendInvite(
      tenantConnection,
      tenantSchema,
      email,
    );
  }
}