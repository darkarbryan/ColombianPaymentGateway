import { jest } from '@jest/globals';
import { PaymentGatewayRequestError } from '../ports/payment-gateway.port';
import { HttpPaymentGatewayAdapter } from './http-payment-gateway.adapter';

describe('HttpPaymentGatewayAdapter', () => {
  const configService = {
    getOrThrow: (key: string) =>
      ({
        PAYMENT_GATEWAY_BASE_URL: 'https://payments.example/v1',
        PAYMENT_GATEWAY_TRANSACTION_PATH: '/transactions',
        PAYMENT_GATEWAY_PRIVATE_KEY: 'private-key',
      })[key],
  };

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('reads a transaction with the private key', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        data: {
          id: 'txn-1',
          reference: 'ref-1',
          status: 'APPROVED',
          status_message: 'Aprobada',
          amount_in_cents: 13078500,
          currency: 'COP',
          payment_method_type: 'CARD',
        },
      }),
    } as Response);
    const adapter = new HttpPaymentGatewayAdapter(configService as never);

    await expect(adapter.findTransaction('txn-1')).resolves.toMatchObject({
      id: 'txn-1',
      status: 'APPROVED',
      amountInCents: 13078500,
    });
    expect(fetchMock).toHaveBeenCalledWith(
      'https://payments.example/v1/transactions/txn-1',
      {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: 'Bearer private-key',
        },
      },
    );
  });

  it('maps a missing transaction and a network failure', async () => {
    const adapter = new HttpPaymentGatewayAdapter(configService as never);
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 404,
    } as Response);
    await expect(adapter.findTransaction('txn-1')).rejects.toMatchObject({
      notFound: true,
    });

    jest.spyOn(global, 'fetch').mockRejectedValue(new Error('offline'));
    await expect(adapter.findTransaction('txn-1')).rejects.toBeInstanceOf(
      PaymentGatewayRequestError,
    );

    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);
    await expect(adapter.findTransaction('txn-1')).rejects.toThrow(
      'Payment gateway transaction query failed with 500',
    );

    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ data: { status: 'APPROVED' } }),
    } as Response);
    await expect(adapter.findTransaction('txn-1')).rejects.toThrow(
      'Payment gateway transaction response is invalid',
    );
  });
});
