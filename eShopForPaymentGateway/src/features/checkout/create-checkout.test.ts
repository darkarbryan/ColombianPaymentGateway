import { jest } from '@jest/globals';
import { createCheckout } from './create-checkout';
import { emptyDeliveryDetails } from './checkout-types';

describe('createCheckout', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('sends the purchase intent without amounts', async () => {
    const fetchMock = jest.fn(async () =>
      Promise.resolve({
        ok: true,
        json: async () => ({
          reference: 'pay-ref-1',
          amountInCents: 12878500,
          currency: 'COP',
          integritySignature: 'sig',
          publicKey: 'pub_test',
          expiresAt: '2026-12-27T18:00:00.000Z',
          taxInCents: 1900000,
        }),
      } as Response),
    );
    global.fetch = fetchMock as typeof fetch;

    await createCheckout({
      orderRequestKey: '11111111-1111-4111-8111-111111111111',
      productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
      quantity: 1,
      delivery: {
        ...emptyDeliveryDetails,
        fullName: 'Ana Perez',
        email: 'ana@example.com',
        phoneNumber: '3001234567',
        legalId: '123456789',
        recipientName: 'Ana Perez',
        addressLine1: 'Calle 1 # 2-3',
        cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
      },
    });

    const body = JSON.parse(
      String((fetchMock.mock.calls[0]?.[1] as RequestInit).body),
    ) as Record<string, unknown>;
    expect(body).toEqual({
      orderRequestKey: '11111111-1111-4111-8111-111111111111',
      items: [
        {
          productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
          quantity: 1,
        },
      ],
      customer: {
        fullName: 'Ana Perez',
        email: 'ana@example.com',
        phoneNumber: '3001234567',
        legalIdType: 'CC',
        legalId: '123456789',
      },
      delivery: {
        recipientName: 'Ana Perez',
        addressLine1: 'Calle 1 # 2-3',
        phoneNumber: '3001234567',
        cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
      },
    });
    expect(body).not.toHaveProperty('amountInCents');
  });
});
