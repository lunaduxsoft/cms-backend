import {
  CanActivate,
  ExecutionContext,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';

@Injectable()
export class TenantAuthGuard implements CanActivate {
  constructor(
    private jwtService: JwtService,
    private reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = request.cookies['AccessToken'];
    if (!token) throw new UnauthorizedException('Not Logged In');

    try {
      const decoded: any = this.jwtService.verify(token);
      const tenantFromToken = decoded.tenant;
      const tenantFromHost = request.headers.subhost;

      if (tenantFromToken !== tenantFromHost) {
        throw new UnauthorizedException('Unauthorized');
      }
      return true;
    } catch (error) {
      throw error instanceof UnauthorizedException
        ? error
        : new InternalServerErrorException(`Error :  ${error.message}`);
    }
  }
}
