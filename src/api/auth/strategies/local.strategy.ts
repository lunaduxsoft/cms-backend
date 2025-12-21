import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import { AuthenticationService } from '../services/auth.service';
import { LoginDto } from '../dto/login.dto';
import { DataSource } from 'typeorm';
import { TenantRequest } from 'src/api/multi-tenancy/interface/tenant.interface';
import * as crypto from 'crypto';
import { ConfigService } from '@nestjs/config';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  private readonly logger = new Logger(LocalStrategy.name);

  constructor(
    private readonly authenticationService: AuthenticationService,
    private readonly configService: ConfigService,
  ) {
    super({ usernameField: 'email_id', passReqToCallback: true });
  }

  async validate(
    req: TenantRequest,
    email_id: string,
    password: string,
  ): Promise<LoginDto> {
    try {
      const tenant: string = Array.isArray(req.headers.subhost)
        ? req.headers.subhost[0]
        : req.headers.subhost;

      if (!tenant) {
        throw new UnauthorizedException('Tenant is required');
      }
      const tenantConnection: DataSource = req.tenantConnection;
      if (!tenantConnection) {
        throw new UnauthorizedException('Tenant connection not found');
      }

      // CAPTCHA check
      const captchaId = req.body?.captcha_id;
      const captchaInput = req.body?.captcha_input;

      let plainPassword: string;
      let plainEmail: string;

      try {
        const loginPrivateKey = this.configService.get<string>(
          'app.loginPrivateKey',
        );
        const emailBuffer = Buffer.from(email_id, 'base64');
        if (emailBuffer.length > 1024) {
          throw new BadRequestException('Email payload too large');
        }
        plainEmail = crypto
          .privateDecrypt(
            {
              key: loginPrivateKey,
              padding: crypto.constants.RSA_PKCS1_OAEP_PADDING,
              oaepHash: 'sha256',
            },
            emailBuffer,
          )
          .toString('utf-8')
          .toLowerCase()
          .trim();

        if (!plainEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(plainEmail)) {
          throw new UnauthorizedException('Invalid email');
        }

        const passBuffer = Buffer.from(password, 'base64');
        if (passBuffer.length > 1024) {
          // prevent resource exhaustion attack
          throw new BadRequestException('Password payload too large');
        }
        plainPassword = crypto
          .privateDecrypt(
            {
              key: loginPrivateKey,
              padding: crypto.constants.RSA_PKCS1_OAEP_PADDING, // OAEP padding
              oaepHash: 'sha256',
            },
            passBuffer,
          )
          .toString('utf-8');

        if (!plainPassword) {
          throw new UnauthorizedException('Invalid password');
        }
      } catch (err) {
        throw new UnauthorizedException('Invalid Credentials');
      }

      const user =
        await this.authenticationService.validateLoginWithCaptchaAndRateLimit(
          tenantConnection,
          plainEmail,
          plainPassword,
          captchaId,
          captchaInput,
        );

      return { ...user, tenant };
    } catch (error) {
      logError('Error logging in', this.logger, error);
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException(
            'Failed to Login. Please try again later',
          );
    }
  }
}
