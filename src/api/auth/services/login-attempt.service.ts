import { InjectRedis } from '@nestjs-modules/ioredis';
import { Injectable, Logger } from '@nestjs/common';
import Redis from 'ioredis';
import { logError } from 'src/utils/helper-functions/error-logger.util';

@Injectable()
export class LoginAttemptService {
  private readonly logger = new Logger(LoginAttemptService.name);

  private readonly prefix = 'login_attempt:';
  private readonly maxAttemptsForCaptcha = 3;
  private readonly maxAttemptsForRateLimit = 10;
  private readonly attemptTTLSeconds = 60; // 1 minute window
  private readonly blockTTLSeconds = 3600; // 1 hour block

  constructor(@InjectRedis() private readonly redisClient: Redis) {}

  private getAttemptKey(email: string) {
    return `${this.prefix}${email}`;
  }

  private getBlockedKey(email: string) {
    return `login_blocked:${email}`;
  }

  async recordFailure(email: string): Promise<number> {
    const attemptKey = this.getAttemptKey(email);
    const blockedKey = this.getBlockedKey(email);

    try {
      const attempts = await this.redisClient.incr(attemptKey);
      if (attempts === 1) {
        await this.redisClient.expire(attemptKey, this.attemptTTLSeconds);
      }

      if (attempts > this.maxAttemptsForRateLimit) {
        await this.redisClient.set(
          blockedKey,
          'true',
          'EX',
          this.blockTTLSeconds,
        );
        await this.redisClient.del(attemptKey); // reset attempts
      }

      return attempts;
    } catch (error) {
      logError(
        `Failed to record login attempt for ${email}`,
        this.logger,
        error,
      );
      return 0; // fallback: 0 attempts recorded
    }
  }

  async isBlocked(email: string): Promise<boolean> {
    try {
      const blocked = await this.redisClient.get(this.getBlockedKey(email));
      return blocked === 'true';
    } catch (error) {
      logError(
        `Failed to blocked status for user :${email}`,
        this.logger,
        error,
      );
      return false;
    }
  }

  async clearAttempts(email: string) {
    try {
      await this.redisClient.del(this.getAttemptKey(email));
    } catch (error) {
      logError(
        `Failed to clear login attempts for ${email}`,
        this.logger,
        error,
      );
    }
  }

  async needsCaptcha(email: string): Promise<boolean> {
    try {
      const count = await this.redisClient.get(this.getAttemptKey(email));

      return parseInt(count || '0', 10) >= this.maxAttemptsForCaptcha;
    } catch (error) {
      logError(
        `Failed to check login attempts for ${email}`,
        this.logger,
        error,
      );
      return false; // fallback: don't block login (fail open)
    }
  }
}
