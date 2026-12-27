import pg from 'pg';
import { readDatabaseSsl } from './database-ssl';
import { loadEnv } from './load-env';
import { runMigrations } from './run-migrations';
import { runSeed } from './run-seed';

/** Drops the public schema, then recreates and seeds the database. */
export async function resetDatabase(): Promise<void> {
  loadEnv();
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }

  const client = new pg.Client({
    connectionString: url,
    ssl: readDatabaseSsl(url),
  });
  await client.connect();
  try {
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
  } finally {
    await client.end();
  }

  await runMigrations();
  await runSeed();
}

if (process.argv[1]?.includes('reset-database')) {
  resetDatabase()
    .then(() => {
      console.log('Database recreated and seeded');
    })
    .catch((error: unknown) => {
      console.error(error instanceof Error ? error.message : 'Database reset failed');
      process.exitCode = 1;
    });
}
