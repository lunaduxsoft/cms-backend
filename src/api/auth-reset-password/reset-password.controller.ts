import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { TenantConnection } from 'src/utils/decorators/tenant-connection.decorator';
import { DataSource } from 'typeorm';
import { Uuid } from 'src/common/types/common.type';
import { ResetPasswordService } from './reset-password.service';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { ForgotPasswordDto } from './dto/forget-password.dto';
import { TenantSchema } from 'src/utils/decorators/tenant-schema.decorator';
import { ResetPasswordTokenEntity } from './entities/reset-password.entity';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';

@Controller('authentication')
export class ResetPasswordController {
  constructor(private readonly resetPasswordService: ResetPasswordService) {}

  @Post('forgot-password')
  async sendForgotPasswordMail(
    @TenantConnection() tenantConnection: DataSource,
    @TenantSchema() tenantSchema: string,
    @Body() forgotPassword: ForgotPasswordDto,
  ): Promise<CommonResponseDto> {
    return this.resetPasswordService.storeTokenAndSendMail(
      tenantConnection,
      tenantSchema,
      forgotPassword,
    );
  }

  @Get('reset-password')
  async validateInvite(
    @TenantConnection() tenantConnection: DataSource,
    @Query('token') token: string,
  ): Promise<CommonResponseDto> {
    return this.resetPasswordService.validateResetPasswordLink(
      tenantConnection,
      token,
    );
  }

  @Post('reset-password')
  async resetPassword(
    @TenantConnection() tenantConnection: DataSource,
    @Query('id') resetId: Uuid,
    @Body() resetpassword: ResetPasswordDto,
  ): Promise<CommonResponseDto> {
    return this.resetPasswordService.handleResetPassword(
      tenantConnection,
      resetId,
      resetpassword,
    );
  }
}