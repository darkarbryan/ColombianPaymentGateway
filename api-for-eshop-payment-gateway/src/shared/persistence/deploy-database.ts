import { runMigrations } from './run-migrations';
import { runSeed } from './run-seed';

/** Applies pending migrations and loads the catalog seed before the API starts. */
export async function deployDatabase(): Promise<void> {
  await runMigrations();
  console.log('Database migrations applied');
  await runSeed();
  console.log('Database seed loaded');
}

if (process.argv[1]?.includes('deploy-database')) {
  deployDatabase().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Database deploy failed');
    process.exitCode = 1;
  });
}
