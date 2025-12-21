import {
  createParamDecorator,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { TenantRequest } from 'src/api/multi-tenancy/interface/tenant.interface';
import { DataSource } from 'typeorm';

export const TenantConnection = createParamDecorator(
  (data: unknown, context: ExecutionContext): DataSource => {
    const request: TenantRequest = context.switchToHttp().getRequest();
    // console.log('REQ PARAMS:', request.params);
    // console.log('REQ QUERY:', request.query);
    // console.log('REQ HEADERS:', request.headers);

    if (!request.tenantConnection) {
      throw new ForbiddenException(
        'Tenant connection not found on request object',
      );
    }

    return request.tenantConnection;
  },
);
