import {
  createParamDecorator,
  ExecutionContext,
  UnauthorizedException,
} from '@nestjs/common';
import { TenantRequest } from 'src/api/multi-tenancy/interface/tenant.interface';

export const TenantSchema = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request: TenantRequest = ctx.switchToHttp().getRequest();

    if (!request.tenantSchema) {
      throw new UnauthorizedException(
        'Tenant subhost not found on request object',
      );
    }

    return request.tenantSchema;
  },
);
