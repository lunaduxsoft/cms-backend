import 'ts-node/register';
import 'tsconfig-paths/register';
import { execSync } from 'child_process';
import { format } from 'date-fns';

//pratham -  to automate migration process in dev environment
//!!use only in dev!!

const migrationBaseName = process.argv[2];
if (!migrationBaseName) {
  console.error('Usage: yarn migration:dev <MigrationName>');
  process.exit(1);
}

// const timestamp = format(new Date(), 'yyyyMMddHHmmss');
// const migrationName = `${timestamp}-${migrationBaseName}`;

// generate migration
console.log(`Generating migration: ${migrationBaseName}`);
execSync(
  `yarn ts-node -r tsconfig-paths/register ./node_modules/typeorm/cli.js migration:generate ./src/migrations/${migrationBaseName} -d ./src/infra/database/database.source.ts`,
  { stdio: 'inherit' },
);

//run migrations across all schemas
console.log('Running migrations on all schemas...');
execSync(`yarn migration:run:all`, { stdio: 'inherit' });

console.log(
  `\n✅ Migration generated and applied successfully: ${migrationBaseName}\n`,
);
