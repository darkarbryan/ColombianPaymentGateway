/** Enables TLS for managed Postgres hosts that require it. */
export function readDatabaseSsl(
  databaseUrl: string,
  sslFlag = process.env.DATABASE_SSL,
): false | { rejectUnauthorized: false } {
  if (sslFlag === 'true' || databaseUrl.includes('sslmode=require')) {
    return { rejectUnauthorized: false };
  }
  return false;
}
