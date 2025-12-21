import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Request } from 'express';
import { plainToInstance } from 'class-transformer';
import { LoginDto } from '../dto/login.dto';
import { TenantRequest } from 'src/api/multi-tenancy/interface/tenant.interface';
import { DataSource } from 'typeorm';
import { AuthenticationService } from '../services/auth.service';
import { RedisSessionService } from '../sessions/redis-session.service';
import { JwtPayloadInterface } from '../interfaces/jwt-payload.interface';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    private readonly configService: ConfigService,
    private readonly authService: AuthenticationService,
    private readonly redisSessionService: RedisSessionService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromExtractors([
        (request: Request) => {
          return request?.cookies?.AccessToken;
        },
      ]),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('app.jwtAccessSecret'),
      algorithms: ['HS256'],
      passReqToCallback: true,
    });
  }

  async validate(req: TenantRequest, payload: JwtPayloadInterface) {
    if (!payload.sub || !payload.sessionId || !payload.email) {
      throw new UnauthorizedException('Invalid JWT payload');
    }
    if (!req.tenantConnection) {
      throw new UnauthorizedException('Tenant connection not found');
    }
    const tenantConnection: DataSource = req.tenantConnection;
    const email = payload.email.toLowerCase().trim();
    const user = await this.authService.getUserForJwtValidation(
      tenantConnection,
      email,
      payload.sub,
    );

    if (!user) {
      throw new UnauthorizedException(
        'User is no longer active or does not exist',
      );
    }

    const sessionIdFromToken = payload.sessionId;
    const sessionIdInRedis = await this.redisSessionService.getUserSession(
      user.id,
    );

    if (!sessionIdInRedis || sessionIdInRedis !== sessionIdFromToken) {
      throw new UnauthorizedException('Invalid or expired session');
    }

    return plainToInstance(LoginDto, user, { excludeExtraneousValues: true });
  }
}
