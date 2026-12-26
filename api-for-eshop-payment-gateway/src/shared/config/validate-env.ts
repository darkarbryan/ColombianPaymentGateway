const requiredKeys = [
  'DATABASE_URL',
  'CORS_ORIGIN',
  'PAYMENT_GATEWAY_BASE_URL',
  'PAYMENT_GATEWAY_MERCHANT_INFO_PATH',
  'PAYMENT_GATEWAY_TRANSACTION_PATH',
  'PAYMENT_GATEWAY_PUBLIC_KEY',
  'PAYMENT_GATEWAY_PRIVATE_KEY',
  'PAYMENT_GATEWAY_INTEGRITY_SECRET',
] as const;

/** Validates required environment variables and applies safe defaults. */
export function validateEnv(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const missing = requiredKeys.filter((key) => {
    const value = config[key];
    return typeof value !== 'string' || value.trim() === '';
  });

  if (missing.length > 0) {
    throw new Error(`Missing environment variables: ${missing.join(', ')}`);
  }

  return {
    ...config,
    PORT: config.PORT ?? '3000',
  };
}
