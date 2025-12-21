import { AppConfig } from './app-config.type';
import { DatabaseConfig } from '../database/config/database-config.type';

export type GlobalConfigType = {
  app: AppConfig;
  database: DatabaseConfig;
};
