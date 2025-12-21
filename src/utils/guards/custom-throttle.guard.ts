import { ThrottlerGuard } from '@nestjs/throttler';
import { ExecutionContext, Injectable } from '@nestjs/common';
import * as crypto from 'crypto';
@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected generateKey(context: ExecutionContext): string {
    const req = context.switchToHttp().getRequest();
    const ip =
      req.headers['x-forwarded-for']?.split(',')[0]?.trim() ||
      req.socket.remoteAddress ||
      'unknown';
    const email = req.body?.email || '';

    // hash email so PII isn’t leaked in logs or redis keys -- pratham
    const emailHash = email
      ? crypto.createHash('sha256').update(email).digest('hex')
      : '';

    return `auth:login:${ip}:${emailHash}`;
  }
}
