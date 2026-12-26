import { createDataSource } from './data-source';
import { loadEnv } from './load-env';

/** Applies pending schema migrations. */
export async function runMigrations(): Promise<void> {
  loadEnv();
  const dataSource = createDataSource();
  await dataSource.initialize();
  try {
    await dataSource.runMigrations();
  } finally {
    await dataSource.destroy();
  }
}

if (process.argv[1]?.includes('run-migrations')) {
  runMigrations().catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : 'Migration failed');
    process.exitCode = 1;
  });
}
