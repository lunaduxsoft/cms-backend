import { ConfigModule } from '@nestjs/config';
import { DataSource } from 'typeorm';
import { getConfig } from './config/database-config';

async function logEntityColumns() {
  ConfigModule.forRoot({
    isGlobal: true,
    envFilePath: ['.env'],
  });

  const baseConfig = getConfig();

  const dataSource = new DataSource({
    ...baseConfig,
    // schema: process.env.DATABASE_SCHEMA || 'public'
  });

  await dataSource.initialize();

  for (const entityMetadata of dataSource.entityMetadatas) {
    console.log(
      `${entityMetadata.name}: ${entityMetadata.columns.length} columns`,
    );
  }

  await dataSource.destroy();
}

logEntityColumns().catch((err) => {
  console.error('Error logging entity columns:', err);
  process.exit(1);
});
