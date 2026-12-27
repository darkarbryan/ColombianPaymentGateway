import { DataSource } from 'typeorm';
import { readDatabaseSsl } from './database-ssl';
import { schemaMigrations } from './migrations';

/** Builds the TypeORM data source used by migrations. */
export function createDataSource(): DataSource {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }

  return new DataSource({
    type: 'postgres',
    url,
    ssl: readDatabaseSsl(url),
    synchronize: false,
    migrationsRun: false,
    migrations: schemaMigrations,
    migrationsTableName: 'schema_migration',
  });
}
