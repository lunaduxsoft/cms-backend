import { Uuid } from 'src/common/types/common.type';

export interface JwtPayloadInterface {
  sub: Uuid;
  email: string;
  sessionId: string;
  tenant: string;
  iat?: number;
  exp?: number;
}
