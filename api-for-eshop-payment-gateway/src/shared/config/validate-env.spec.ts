import { validateEnv } from './validate-env';

const validEnv = {
  DATABASE_URL: 'postgres://eshop:eshop@localhost:5432/eshop',
  CORS_ORIGIN: 'http://localhost:5173',
  PAYMENT_GATEWAY_BASE_URL: 'https://payments.example/v1',
  PAYMENT_GATEWAY_MERCHANT_INFO_PATH: '/merchants/info',
  PAYMENT_GATEWAY_TRANSACTION_PATH: '/transactions',
  PAYMENT_GATEWAY_PUBLIC_KEY: 'public-key',
  PAYMENT_GATEWAY_PRIVATE_KEY: 'private-key',
  PAYMENT_GATEWAY_INTEGRITY_SECRET: 'integrity-secret',
};

describe('validateEnv', () => {
  it('returns the config and a default port when required values exist', () => {
    expect(validateEnv(validEnv)).toMatchObject({
      ...validEnv,
      PORT: '3000',
    });
  });

  it('rejects a missing required variable', () => {
    expect(() => validateEnv({ ...validEnv, DATABASE_URL: '' })).toThrow(
      'Missing environment variables: DATABASE_URL',
    );
  });
});
