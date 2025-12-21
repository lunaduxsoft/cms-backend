import {
  HttpException,
  HttpStatus,
  Injectable,
  InternalServerErrorException,
  Logger,
} from '@nestjs/common';
import * as svgCaptcha from 'svg-captcha';
import { Redis } from 'ioredis';
import { randomUUID } from 'crypto';
import { logError } from 'src/utils/helper-functions/error-logger.util';
import { ConfigService } from '@nestjs/config';
import { InjectRedis } from '@nestjs-modules/ioredis';

@Injectable()
export class CaptchaService {
  private readonly logger = new Logger(CaptchaService.name);
  constructor(
    @InjectRedis() private readonly redisClient: Redis,
    private readonly configService: ConfigService,
  ) {}

  async generateCaptcha(
    email: string,
  ): Promise<{ captchaId: string; image: string }> {
    try {
      email = email.toLowerCase().trim();

      const attemptKey = `captcha:attempts:${email}`;
      const attempts = await this.redisClient.incr(attemptKey);

      if (attempts === 1) await this.redisClient.expire(attemptKey, 60); // 60s window
      if (attempts > 5)
        throw new HttpException(
          'Too many CAPTCHA requests',
          HttpStatus.TOO_MANY_REQUESTS,
        );

      const captcha = svgCaptcha.create({
        size: this.configService.get<number>('app.captchaSize') || 6,
        noise: this.configService.get<number>('app.captchaNoise') || 2,
        color: false,
        background: '#ffffff',
      });

      const captchaId = randomUUID();
      const captchaKey = `captcha:${email}:${captchaId}`;

      await this.redisClient.set(
        captchaKey,
        captcha.text,
        'EX',
        300, // 5 minutes
      );

      return { captchaId, image: captcha.data };
    } catch (error) {
      logError('Failed to generate CAPTCHA', this.logger, error);
      throw new InternalServerErrorException('CAPTCHA generation failed');
    }
  }

  async validateCaptcha(
    email: string,
    captchaId: string,
    input: string,
  ): Promise<boolean> {
    email = email.toLowerCase().trim();
    const captchaKey = `captcha:${email}:${captchaId}`;

    try {
      const expected = await this.redisClient.get(captchaKey);
      if (!expected) return false;

      // cleanup after one-time use
      await this.redisClient.del(captchaKey);

      return input.toLowerCase() === expected.toLowerCase();
    } catch (error) {
      logError(`Failed to validate CAPTCHA ${captchaId}`, this.logger, error);
      return false; // fail-safe: don't block user, but require new CAPTCHA
    }
  }
}
