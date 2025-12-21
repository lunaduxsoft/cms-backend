import 'dotenv/config';
import { DatabaseConfig } from './database-config.type';

export function getDatabaseRuntimeConfig(): DatabaseConfig {
  return {
    type: 'postgres',
    host: process.env.DATABASE_HOST!,
    port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
    database: process.env.DATABASE_NAME!,
    username: process.env.DATABASE_USERNAME!,
    password: process.env.DATABASE_PASSWORD!,
    logging: process.env.DATABASE_LOGGING === 'true',
    ssl:
      process.env.DATABASE_SSL_ENABLED === 'true'
        ? {
            rejectUnauthorized:
              process.env.DATABASE_REJECT_UNAUTHORIZED === 'true',
            ca: process.env.DATABASE_CA ?? undefined,
            key: process.env.DATABASE_KEY ?? undefined,
            cert: process.env.DATABASE_CERT ?? undefined,
          }
        : undefined,
    entities: [__dirname + '../../../../api/**/*.entity{.ts,.js}'],
  };
}
