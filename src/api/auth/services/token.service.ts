import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { Response, Request } from 'express';
import { randomUUID } from 'crypto';
import { Uuid } from 'src/common/types/common.type';

export interface TokenPayload {
  sub: Uuid;
  email?: string;
  sessionId: string;
}

@Injectable()
export class TokenService {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
  ) {}

  generateAccessToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, {
      expiresIn: this.configService.get<number>('app.jwtAccessExpiration'),
      secret: this.configService.get<string>('app.jwtAccessSecret'),
      algorithm: 'HS256',
    });
  }

  generateRefreshToken(payload: TokenPayload): string {
    return this.jwtService.sign(payload, {
      expiresIn: this.configService.get<number>('app.jwtRefreshExpiration'),
      secret: this.configService.get<string>('app.jwtRefreshSecret'),
      algorithm: 'HS256',
    });
  }

  setTokensCookies(
    request: Request,
    res: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const isProd = this.configService.get('app.nodeEnv') === 'production';

    const accessTtlSeconds =
      this.configService.get<number>('app.jwtAccessExpiration') * 1000;
    const refreshTtlSeconds =
      this.configService.get<number>('app.jwtRefreshExpiration') * 1000;

    const origin = request.headers.origin || '';
    const isLocalhost =
      origin.includes('localhost') || origin.includes('127.0.0.1');

    // res.cookie('AccessToken', accessToken, {
    //   httpOnly: true,
    //   secure: isProd,
    //   // sameSite: isProd ? 'strict' : 'lax',
    //   sameSite: isLocalhost ? 'none' : isProd ? 'strict' : 'lax',
    //   path: '/',
    //   maxAge: accessTtlSeconds,
    // });

    // res.cookie('RefreshToken', refreshToken, {
    //   httpOnly: true,
    //   secure: isProd,
    //   sameSite: isProd ? 'strict' : 'lax',
    //   path: '/authentication/refresh-token',
    //   maxAge: refreshTtlSeconds,
    // });

    res.cookie('AccessToken', accessToken, {
      httpOnly: true,
      secure: false, // localhost HTTP
      sameSite: 'lax', // works on localhost
      path: '/',
      maxAge: accessTtlSeconds,
    });
    res.cookie('RefreshToken', refreshToken, {
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      path: '/authentication/refresh-token',
      maxAge: refreshTtlSeconds,
    });
  }

  clearTokensCookies(res: Response): void {
    const isProd = this.configService.get('app.nodeEnv') === 'production';

    res.clearCookie('AccessToken', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'strict' : 'lax',
      path: '/',
    });

    res.clearCookie('RefreshToken', {
      httpOnly: true,
      secure: isProd,
      sameSite: isProd ? 'strict' : 'lax',
      path: '/authentication/refresh-token',
    });
  }

  generateSessionIds() {
    return {
      accessSessionId: randomUUID(),
      refreshSessionId: randomUUID(),
    };
  }
}
