import { Request } from 'express';
import { DataSource } from 'typeorm';

export interface TenantRequest extends Request {
  tenantConnection?: DataSource;
  tenantSchema: string;
}
