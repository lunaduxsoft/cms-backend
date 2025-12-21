import { Uuid } from 'src/common/types/common.type';
import { DataSource } from 'typeorm';

export class RequestUpdatedEvent {
  constructor(
    public readonly tenantConnection: DataSource,
    public readonly requestId: Uuid,
  ) {}
}
