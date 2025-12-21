import * as crypto from 'crypto';
import { InternalServerErrorException } from '@nestjs/common';
import { HOURS_TO_MS, INVITE_EXPIRY_HOUR } from 'src/constants/app.constant';
import { ConfigService } from '@nestjs/config';

export async function generateToken(configService: ConfigService): Promise<{
  plainToken: string;
  hashedToken: string;
  expiresAt: Date;
}> {
  try {
    const plainToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHmac('sha256', configService.get<string>('app.inviteSecret'))
      .update(plainToken)
      .digest('hex');

    const expiresAt = new Date(Date.now() + INVITE_EXPIRY_HOUR * HOURS_TO_MS);
    return { plainToken, hashedToken, expiresAt };
  } catch (error) {
    throw new InternalServerErrorException('Error generating token.');
  }
}
