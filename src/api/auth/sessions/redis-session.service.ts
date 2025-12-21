import { InjectRedis } from '@nestjs-modules/ioredis';
import { Injectable } from '@nestjs/common';
import Redis from 'ioredis';
import { Uuid } from 'src/common/types/common.type';

@Injectable()
export class RedisSessionService {
  constructor(@InjectRedis() private readonly redis: Redis) {}
  async setUserSession(
    userId: Uuid,
    sessionId: string,
    ttl: number,
    type: 'access' | 'refresh' = 'access',
  ) {
    await this.redis.set(`session:${userId}:${type}`, sessionId, 'EX', ttl);
  }

  async getUserSession(
    userId: Uuid,
    type: 'access' | 'refresh' = 'access',
  ): Promise<string | null> {
    return this.redis.get(`session:${userId}:${type}`);
  }

  async clearUserSession(userId: Uuid) {
    await Promise.all([
      this.redis.del(`session:${userId}:access`),
      this.redis.del(`session:${userId}:refresh`),
    ]);
  }
}
