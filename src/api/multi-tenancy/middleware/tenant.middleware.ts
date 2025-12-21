import {
  Injectable,
  NestMiddleware,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { NextFunction, Response } from 'express';
import { TenantConnectionService } from '../tenant-connection.service';
import { TenantRequest } from '../interface/tenant.interface';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  constructor(
    private readonly tenantConnectionService: TenantConnectionService,
  ) {}

  async use(req: TenantRequest, res: Response, next: NextFunction) {
    const subhost: string = Array.isArray(req.headers.subhost)
      ? req.headers.subhost[0]
      : req.headers.subhost;

    if (!subhost) {
      throw new UnauthorizedException('Tenant domain is missing');
    }

    const tenant = await this.tenantConnectionService.doesSchemaExist(subhost);
    if (!tenant) throw new NotFoundException(`Tenant does not exist`);

    req.tenantSchema = subhost;
    // Create a tenant-specific connection (if not already cached)
    req.tenantConnection =
      await this.tenantConnectionService.getTenantConnection(subhost);

    next();
  }
}
