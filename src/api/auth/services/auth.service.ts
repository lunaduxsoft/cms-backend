import {
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoginDto } from '../dto/login.dto';
import { plainToInstance } from 'class-transformer';
import * as bcrypt from 'bcrypt';
import { Response, Request } from 'express';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { MinimalUserDto } from 'src/api/teams/users/dto/minimal-user.dto';
import { UserInviteStatus } from 'src/constants/enums/system.enums';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { RedisSessionService } from '../sessions/redis-session.service';
import { CaptchaService } from '../../../infra/captcha/captcha.service';
import { LoginAttemptService } from './login-attempt.service';
import { RepositoryProvider } from 'src/api/multi-tenancy/repository-provider.service';
import { Uuid } from 'src/common/types/common.type';
import { JwtPayloadInterface } from '../interfaces/jwt-payload.interface';
import { TokenService } from './token.service';
import { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions';
import { TenantRequest } from 'src/api/multi-tenancy/interface/tenant.interface';
import { UserEntity } from 'src/api/teams/users/entities/user.entity';

@Injectable()
export class AuthenticationService {
  private readonly logger = new Logger(AuthenticationService.name);

  constructor(
    private readonly repositoryProvider: RepositoryProvider,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    private readonly redisSessionService: RedisSessionService,
    public readonly captchaService: CaptchaService,
    public readonly loginAttemptService: LoginAttemptService,
    private readonly tokenService: TokenService,
  ) {}

  async validateLoginWithCaptchaAndRateLimit(
    tenantConnection: DataSource,
    email: string,
    password: string,
    captchaId?: string,
    captchaInput?: string,
  ): Promise<LoginDto> {
    //check if user is blocked
    const isBlocked = await this.loginAttemptService.isBlocked(email);
    if (isBlocked) {
      throw new UnauthorizedException({
        message:
          'User is temporarily blocked due to multiple failed login attempts. Try again later.',
      });
    }

    // check if captcha is needed
    const needsCaptcha = await this.loginAttemptService.needsCaptcha(email);
    if (needsCaptcha) {
      const isValid = await this.captchaService.validateCaptcha(
        email,
        captchaId,
        captchaInput,
      );
      if (!isValid) {
        await this.loginAttemptService.recordFailure(email);
        throw new UnauthorizedException({
          message: 'Invalid CAPTCHA',
        });
      }
    }

    try {
      const user = await this.validateUser(tenantConnection, email, password);
      await this.loginAttemptService.clearAttempts(email);
      return user;
    } catch (err) {
      await this.loginAttemptService.recordFailure(email);
      throw new UnauthorizedException({
        message: 'Invalid Credentials',
      });
    }
  }

  public async validateUser(
    tenantConnection: DataSource,
    email_id: string,
    plainTextPassword: string,
  ): Promise<LoginDto> {
    try {
      const user = await this.getUserByEmail(tenantConnection, email_id);
      await this.verifyPassword(plainTextPassword, user.password);
      delete user.password;
      return plainToInstance(LoginDto, user, { excludeExtraneousValues: true });
    } catch (error) {
      logError('Error validating user : ', this.logger, error);
      throw new UnauthorizedException('Invalid Credentials');
    }
  }

  public async getUserForJwtValidation(
    tenantConnection: DataSource,
    email: string,
    userId?: Uuid,
  ) {
    const userRepository = this.repositoryProvider.getRepository(
      tenantConnection,
      UserEntity,
    );

    let user;
    if (userId) {
      user = await userRepository.findOne({
        where: {
          id: userId,
          is_active: true,
          invite_status: UserInviteStatus.SIGNED_UP,
        },
        select: ['id', 'email_id', 'first_name', 'middle_name', 'last_name'],
      });
    } else if (email) {
      user = await userRepository.findOne({
        where: {
          email_id: email,
          is_active: true,
          invite_status: UserInviteStatus.SIGNED_UP,
        },
        select: ['id', 'email_id'],
      });
    }

    if (!user) {
      throw new UnauthorizedException('Invalid user');
    }
    return user;
  }

  async getUserByEmail(tenantConnection: DataSource, email_id: string) {
    try {
      const userRepository = this.repositoryProvider.getRepository(
        tenantConnection,
        UserEntity,
      );
      const user = await userRepository.findOne({
        where: {
          email_id,
          is_active: true,
          invite_status: UserInviteStatus.SIGNED_UP,
        },
        select: ['id', 'email_id', 'password', 'is_active', 'invite_status'],
      });

      if (!user) {
        throw new UnauthorizedException('Invalid Credentials');
      }
      return user;
    } catch (error) {
      logError(
        `Error fetching user with email : ${email_id}  `,
        this.logger,
        error,
      );
      throw error instanceof HttpException
        ? error
        : new InternalServerErrorException('Failed to retrieve user');
    }
  }

  private async verifyPassword(
    plainTextPassword: string,
    hashedPassword: string,
  ) {
    const isPasswordMatching = await bcrypt.compare(
      plainTextPassword,
      hashedPassword,
    );
    if (!isPasswordMatching) {
      throw new HttpException('Invalid Credentials', HttpStatus.BAD_REQUEST);
    }
  }

  public async setCookieWithJwtToken(request: Request, res: Response) {
    try {
      const loginDetails: LoginDto = request.user;
      const { accessSessionId, refreshSessionId } =
        this.tokenService.generateSessionIds();

      const accessTokenPayload: JwtPayloadInterface = {
        sub: loginDetails.id ?? loginDetails.id,
        email: loginDetails.email_id.toLowerCase().trim(),
        tenant: loginDetails.tenant,
        sessionId: accessSessionId,
      };

      const refreshTokenPayload = {
        sub: loginDetails.id,
        tenant: loginDetails.tenant,
        sessionId: refreshSessionId,
      };

      const accessToken =
        this.tokenService.generateAccessToken(accessTokenPayload);
      const refreshToken =
        this.tokenService.generateRefreshToken(refreshTokenPayload);

      const accessTtlSeconds = this.configService.get<number>(
        'app.jwtAccessExpiration',
      );
      const refreshTtlSeconds = this.configService.get<number>(
        'app.jwtRefreshExpiration',
      );
      await Promise.all([
        this.redisSessionService.setUserSession(
          loginDetails.id,
          accessSessionId,
          accessTtlSeconds,
          'access',
        ),
        this.redisSessionService.setUserSession(
          loginDetails.id,
          refreshSessionId,
          refreshTtlSeconds,
          'refresh',
        ),
      ]);

      this.tokenService.setTokensCookies(
        request,
        res,
        accessToken,
        refreshToken,
      );

      return res.json({ message: 'Login Successfull!', data: loginDetails });
    } catch (error) {
      logError('JWT Token Generation Failed:', this.logger, error);
      throw new InternalServerErrorException('Failed to generate token');
    }
  }

  public async refreshTokensAndSetCookies(
    req: TenantRequest,
    res: Response,
  ): Promise<{
    user: MinimalUserDto;
    message: string;
  }> {
    try {
      const tenantConnection: DataSource = req.tenantConnection;
      const refreshToken: string = req.cookies.RefreshToken;

      const refreshSecret = this.configService.get<string>(
        'app.jwtRefreshSecret',
      );

      const payload = this.jwtService.verify(refreshToken, {
        secret: refreshSecret,
      });
      if (!payload.sub || !payload.sessionId) {
        throw new UnauthorizedException('Invalid refresh token payload');
      }

      const storedSessionId = await this.redisSessionService.getUserSession(
        payload.sub,
        'refresh',
      );
      if (storedSessionId !== payload.sessionId) {
        throw new UnauthorizedException('Invalid or expired refresh session');
      }

      const user = await this.getUserForJwtValidation(
        tenantConnection,
        '',
        payload.sub,
      );

      if (!user) {
        throw new UnauthorizedException('User not found');
      }

      const { accessSessionId, refreshSessionId } =
        this.tokenService.generateSessionIds();

      const tenantSchema = (
        tenantConnection.options as PostgresConnectionOptions
      ).schema;

      const accessTokenPayload: JwtPayloadInterface = {
        sub: user.id,
        email: user.email_id.toLowerCase().trim(),
        tenant: tenantSchema,
        sessionId: accessSessionId,
      };

      const refreshTokenPayload = {
        sub: user.id,
        sessionId: refreshSessionId,
      };

      const newAccessToken =
        this.tokenService.generateAccessToken(accessTokenPayload);
      const newRefreshToken =
        this.tokenService.generateRefreshToken(refreshTokenPayload);

      const accessTtlSeconds = this.configService.get<number>(
        'app.jwtAccessExpiration',
      );
      const refreshTtlSeconds = this.configService.get<number>(
        'app.jwtRefreshExpiration',
      );

      await Promise.all([
        this.redisSessionService.setUserSession(
          user.id,
          accessSessionId,
          accessTtlSeconds,
          'access',
        ),
        this.redisSessionService.setUserSession(
          user.id,
          refreshSessionId,
          refreshTtlSeconds,
          'refresh',
        ),
      ]);

      this.tokenService.setTokensCookies(
        req,
        res,
        newAccessToken,
        newRefreshToken,
      );

      return { user, message: 'Token refreshed successfully' };
    } catch (error) {
      logError('Error generating refresh token', this.logger, error);
      throw new UnauthorizedException('Invalid refresh token');
    }
  }

  async logout(res: Response, user: MinimalUserDto) {
    try {
      await this.redisSessionService.clearUserSession(user.id);
      this.tokenService.clearTokensCookies(res);
      return { message: 'Logged out successfully' };
    } catch (error) {
      logError('Error logging out', this.logger, error);
      throw new InternalServerErrorException('Failed to logout');
    }
  }
}
