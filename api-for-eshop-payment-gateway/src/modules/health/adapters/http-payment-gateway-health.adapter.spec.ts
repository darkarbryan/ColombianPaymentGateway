import { jest } from '@jest/globals';
import { HttpPaymentGatewayHealthAdapter } from './http-payment-gateway-health.adapter';

describe('HttpPaymentGatewayHealthAdapter', () => {
  const configService = {
    getOrThrow: (key: string) =>
      ({
        PAYMENT_GATEWAY_BASE_URL: 'https://payments.example/v1',
        PAYMENT_GATEWAY_MERCHANT_INFO_PATH: '/merchants/info',
        PAYMENT_GATEWAY_PUBLIC_KEY: 'public-key',
      })[key],
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('calls the merchant info endpoint with the public key', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
    } as Response);
    const adapter = new HttpPaymentGatewayHealthAdapter(configService as never);

    await adapter.ping();

    expect(fetchMock).toHaveBeenCalledWith(
      'https://payments.example/v1/merchants/info',
      {
        method: 'GET',
        headers: { 'x-merchant-public-key': 'public-key' },
      },
    );
  });

  it('fails when the provider responds with an error status', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 503,
    } as Response);
    const adapter = new HttpPaymentGatewayHealthAdapter(configService as never);

    await expect(adapter.ping()).rejects.toThrow(
      'Payment gateway health failed with 503',
    );
  });
});
