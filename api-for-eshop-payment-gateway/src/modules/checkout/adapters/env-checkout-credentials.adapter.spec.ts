import { EnvCheckoutCredentialsAdapter } from './env-checkout-credentials.adapter';

describe('EnvCheckoutCredentialsAdapter', () => {
  it('reads the public key and integrity secret from configuration', () => {
    const adapter = new EnvCheckoutCredentialsAdapter({
      getOrThrow: (key: string) => key,
    } as never);

    expect(adapter.publicKey()).toBe('PAYMENT_GATEWAY_PUBLIC_KEY');
    expect(adapter.integritySecret()).toBe('PAYMENT_GATEWAY_INTEGRITY_SECRET');
  });
});
