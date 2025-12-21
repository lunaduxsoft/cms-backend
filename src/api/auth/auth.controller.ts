import {
  Controller,
  HttpCode,
  Post,
  UseGuards,
  Response,
  Request,
  Body,
  UnauthorizedException,
  Get,
} from '@nestjs/common';
import { AuthenticationService } from './services/auth.service';
import { Response as Res, Request as Req } from 'express';
import { LocalAuthenticationGuard } from './guards/local-authentication.guard';
import { User } from 'src/utils/decorators/user.decorator';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { JwtAuthenticationGuard } from './guards/jwt-authentication.guard';
import { TenantAuthGuard } from '../multi-tenancy/guards/tenant.guard';
import { CommonResponseDto } from 'src/common/dto/common-response.dto';
import { CaptchaService } from 'src/infra/captcha/captcha.service';
import { TenantRequest } from '../multi-tenancy/interface/tenant.interface';
import { Throttle } from '@nestjs/throttler';

@Controller({ path: 'authentication' })
export class AuthenticationController {
  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly captchaService: CaptchaService,
  ) {}

  @Throttle({ default: { limit: 5, ttl: 60 } })
  @UseGuards(LocalAuthenticationGuard)
  @Post('log-in')
  @HttpCode(200)
  async logIn(@Request() request: Req, @Response() response: Res) {
    return await this.authenticationService.setCookieWithJwtToken(
      request,
      response,
    );
  }

  @UseGuards(LocalAuthenticationGuard)
  @Post('refresh-token')
  @HttpCode(200)
  async refreshToken(
    @Request() req: TenantRequest,
    @Response({ passthrough: true }) res: Res,
  ) {
    if (!req.cookies?.RefreshToken)
      throw new UnauthorizedException('Refresh token missing');
    if (!req.tenantConnection)
      throw new UnauthorizedException('Tenant connection not found');

    return this.authenticationService.refreshTokensAndSetCookies(req, res);
  }

  @Post('generate-captcha')
  async generateCaptcha(
    @Body('email_id') email: string,
  ): Promise<CommonResponseDto> {
    const { captchaId, image } =
      await this.captchaService.generateCaptcha(email);
    return { data: { captchaId, image } };
  }

  @HttpCode(200)
  @UseGuards(TenantAuthGuard, JwtAuthenticationGuard)
  @Post('log-out')
  async logout(
    @Response({ passthrough: true })
    res: Res,
    @User() user: MinimalUserDto,
  ) {
    return await this.authenticationService.logout(res, user);
  }
}
