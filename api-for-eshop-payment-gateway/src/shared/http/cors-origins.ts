/** Splits CORS_ORIGIN into the browser origins allowed to call the API. */
export function readCorsOrigins(value: string): string[] {
  return value
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}
