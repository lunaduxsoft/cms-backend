import { Module } from '@nestjs/common';
import { AuthenticationService } from './services/auth.service';
import { AuthenticationController } from './auth.controller';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule } from '@nestjs/config';
import { JwtStrategy } from './strategies/jwt.strategy';
import { LocalStrategy } from './strategies/local.strategy';
import { RedisSessionService } from './sessions/redis-session.service';
import { CaptchaModule } from '../../infra/captcha/captcha.module';
import { LoginAttemptService } from './services/login-attempt.service';
import { JwtAppModule } from 'src/infra/jwt/jwt.module';
import { TenantModule } from 'src/api/multi-tenancy/tenant.module';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { TokenService } from './services/token.service';

@Module({
  imports: [
    TenantModule,
    PassportModule,
    JwtAppModule,
    ConfigModule,
    CaptchaModule,
  ],
  controllers: [AuthenticationController],
  providers: [
    LocalStrategy,
    JwtStrategy,
    TokenService,
    AuthenticationService,
    RedisSessionService,
    LoginAttemptService,
  ],
  exports: [AuthenticationService],
})
export class AuthModule {}
