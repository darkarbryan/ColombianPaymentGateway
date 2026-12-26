import { DataSource } from 'typeorm';
import { CreateSchema1766750000000 } from './migrations/1766750000000-create-schema';

/** Builds the TypeORM data source used by migrations. */
export function createDataSource(): DataSource {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error('DATABASE_URL is required');
  }

  return new DataSource({
    type: 'postgres',
    url,
    migrations: [CreateSchema1766750000000],
    migrationsTableName: 'schema_migration',
  });
}
