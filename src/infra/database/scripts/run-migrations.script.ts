import 'reflect-metadata';
import { createMigrationDataSource } from '../multi-schema-migration.helper';

// List your schemas here or fetch them dynamically from DB
const schemas = [
  // 'public',
  // 'hexa',
  // 'abcl',
  // 'iifl',
  // 'rblfinserve',
  // 'demo',
  // 'hdfc',
];

async function runMigrationsOnSchemas() {
  for (const schema of schemas) {
    console.log(`Running migrations for schema: ${schema}`);
    const dataSource = createMigrationDataSource(schema);

    try {
      console.log(`Running migrations for schema: ${schema}`);
      await dataSource.initialize();
      await dataSource.runMigrations();
      await dataSource.destroy();
      console.log(`✅ Migrations applied successfully on schema: ${schema}`);
    } catch (error) {
      console.error(`❌ Error running migrations on schema: ${schema}`, error);
      process.exit(1);
    } finally {
      try {
        await dataSource.destroy();
      } catch (e) {
        /* ignore */
      }
    }
  }
}
runMigrationsOnSchemas().catch((err) => {
  console.error('Migration runner failed', err);
  process.exit(1);
});
