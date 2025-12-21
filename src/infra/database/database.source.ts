import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { join } from 'path';
import 'dotenv/config';
import { getDatabaseRuntimeConfig } from './config/database-config.runtime';

const baseConfig = getDatabaseRuntimeConfig();

const dataSource = new DataSource({
  ...baseConfig,
  migrations: [join(__dirname, 'migrations', '*{.ts,.js}')],
  synchronize: false,
  // schema: 'demo',
});

export default dataSource;
