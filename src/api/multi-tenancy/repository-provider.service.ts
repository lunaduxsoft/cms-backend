import { Injectable, Scope } from '@nestjs/common';
import { DataSource, Repository, EntityTarget } from 'typeorm';

// @Injectable({ scope: Scope.REQUEST })
@Injectable()
export class RepositoryProvider {
  constructor(private readonly dataSource: DataSource) {}

  getRepository<T>(
    tenantConnection: DataSource,
    entity: EntityTarget<T>,
  ): Repository<T> {
    return tenantConnection.getRepository(entity);
  }
}
