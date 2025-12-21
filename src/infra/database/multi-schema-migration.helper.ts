import { DataSource } from 'typeorm';
import { join } from 'path';
import { getDatabaseRuntimeConfig } from './config/database-config.runtime';

export function createMigrationDataSource(schema: string): DataSource {
  const baseConfig = getDatabaseRuntimeConfig();

  return new DataSource({
    ...baseConfig,
    schema,
    migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
    synchronize: false, // hard override
    name: schema,
  });
}
