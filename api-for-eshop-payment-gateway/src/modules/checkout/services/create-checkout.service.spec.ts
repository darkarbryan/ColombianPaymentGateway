import { jest } from '@jest/globals';
import { errorCodes } from '../../../shared/errors/error-codes';
import {
  DuplicateOrderRequestError,
  InsufficientStockError,
} from '../ports/checkout-store.port';
import { CreateCheckoutService } from './create-checkout.service';

const city = {
  id: 'city-1',
  name: 'Leticia',
  departmentName: 'Amazonas',
};

const quote = {
  currency: 'COP',
  lines: [
    {
      productId: 'product-1',
      quantity: 1,
      unitPriceInCents: 11900000,
      subtotalInCents: 11900000,
      taxRate: 1900,
      taxInCents: 1900000,
    },
  ],
  subtotalInCents: 11900000,
  taxRate: 1900,
  taxInCents: 1900000,
  baseFeeInCents: 178500,
  deliveryFeeInCents: 1000000,
  totalInCents: 13078500,
};

const input = {
  orderRequestKey: '11111111-1111-4111-8111-111111111111',
  items: [{ productId: 'product-1', quantity: 1 }],
  customer: {
    fullName: 'Ana Perez',
    email: 'ana@example.com',
    phoneNumber: '3001234567',
    legalIdType: 'CC' as const,
    legalId: '123456789',
  },
  delivery: {
    recipientName: 'Ana Perez',
    addressLine1: 'Calle 1',
    phoneNumber: '3001234567',
    cityDaneCode: '91001',
  },
};

const stored = {
  orderRequestKey: input.orderRequestKey,
  customer: input.customer,
  items: [
    {
      productId: 'product-1',
      productName: 'Headphones',
      quantity: 1,
      unitPriceInCents: 11900000,
      subtotalInCents: 11900000,
      taxRate: 1900,
      taxInCents: 1900000,
    },
  ],
  delivery: {
    cityId: 'city-1',
    cityName: 'Leticia',
    departmentName: 'Amazonas',
    recipientName: 'Ana Perez',
    addressLine1: 'Calle 1',
    addressLine2: null,
    phoneNumber: '3001234567',
    deliveryFeeInCents: 1000000,
  },
  payment: {
    reference: 'ref-1',
    amountInCents: 13078500,
    currency: 'COP',
    taxInCents: 1900000,
    expiresAt: new Date('2026-12-26T22:10:00.000Z'),
  },
};

function createService(overrides: {
  quotes?: Record<string, unknown>;
  store?: Record<string, unknown>;
  quoteService?: Record<string, unknown>;
} = {}) {
  const quotes = {
    findActiveCity: jest.fn().mockResolvedValue(city),
    findActiveProduct: jest.fn().mockResolvedValue({
      id: 'product-1',
      name: 'Headphones',
      priceInCents: 11900000,
      currency: 'COP',
    }),
    ...overrides.quotes,
  };
  const store = {
    findByOrderRequestKey: jest.fn().mockResolvedValue(null),
    findActiveGatewayConfiguration: jest.fn().mockResolvedValue({
      id: 'config-1',
      transactionTimeAliveSeconds: 600,
    }),
    create: jest.fn().mockResolvedValue(stored),
    ...overrides.store,
  };
  const quoteService = {
    execute: jest.fn().mockResolvedValue(quote),
    ...overrides.quoteService,
  };
  const service = new CreateCheckoutService(
    quoteService as never,
    quotes as never,
    store as never,
    { now: () => new Date('2026-12-26T22:00:00.000Z') },
    {
      publicKey: () => 'public-key',
      integritySecret: () => 'integrity-secret',
    },
  );
  return { service, store, quoteService };
}

describe('CreateCheckoutService', () => {
  it('creates a pending checkout and returns the widget payload', async () => {
    const { service, store } = createService();

    const result = await service.execute(input);

    expect(result.created).toBe(true);
    expect(result.checkout).toMatchObject({
      reference: 'ref-1',
      amountInCents: 13078500,
      currency: 'COP',
      publicKey: 'public-key',
      expiresAt: '2026-12-26T22:10:00.000Z',
      taxInCents: 1900000,
    });
    expect(result.checkout.integritySignature).toHaveLength(64);
    expect(store.create).toHaveBeenCalledWith(
      expect.objectContaining({
        totalInCents: 13078500,
        expiresAt: new Date('2026-12-26T22:10:00.000Z'),
      }),
    );
  });

  it('returns the existing checkout when the same request key is repeated', async () => {
    const { service, store } = createService({
      store: { findByOrderRequestKey: jest.fn().mockResolvedValue(stored) },
    });

    await expect(service.execute(input)).resolves.toMatchObject({
      created: false,
      checkout: { reference: 'ref-1' },
    });
    expect(store.create).not.toHaveBeenCalled();
  });

  it('rejects the same request key with different data', async () => {
    const { service } = createService({
      store: { findByOrderRequestKey: jest.fn().mockResolvedValue(stored) },
    });

    await expect(
      service.execute({
        ...input,
        items: [{ productId: 'product-1', quantity: 2 }],
      }),
    ).rejects.toMatchObject({
      code: errorCodes.orderRequestConflict,
      statusCode: 409,
    });
  });

  it('rejects insufficient stock', async () => {
    const { service } = createService({
      store: {
        create: jest
          .fn()
          .mockRejectedValue(new InsufficientStockError('product-1')),
      },
    });

    await expect(service.execute(input)).rejects.toMatchObject({
      code: errorCodes.insufficientStock,
      statusCode: 409,
    });
  });

  it('replays a checkout created by a concurrent request', async () => {
    const { service } = createService({
      store: {
        findByOrderRequestKey: jest
          .fn()
          .mockResolvedValueOnce(null)
          .mockResolvedValueOnce(stored),
        create: jest.fn().mockRejectedValue(new DuplicateOrderRequestError()),
      },
    });

    await expect(service.execute(input)).resolves.toMatchObject({
      created: false,
      checkout: { reference: 'ref-1' },
    });
  });

  it('rejects an invalid city and a missing gateway configuration', async () => {
    const invalidCity = createService({
      quotes: { findActiveCity: jest.fn().mockResolvedValue(null) },
    });
    await expect(invalidCity.service.execute(input)).rejects.toMatchObject({
      code: errorCodes.invalidCity,
      statusCode: 422,
    });

    const missingConfig = createService({
      store: {
        findActiveGatewayConfiguration: jest.fn().mockResolvedValue(null),
      },
    });
    await expect(missingConfig.service.execute(input)).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it('rejects a missing product after the quote', async () => {
    const { service } = createService({
      quotes: { findActiveProduct: jest.fn().mockResolvedValue(null) },
    });

    await expect(service.execute(input)).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('fails when a duplicate request key cannot be loaded', async () => {
    const { service } = createService({
      store: {
        findByOrderRequestKey: jest.fn().mockResolvedValue(null),
        create: jest.fn().mockRejectedValue(new DuplicateOrderRequestError()),
      },
    });

    await expect(service.execute(input)).rejects.toMatchObject({
      statusCode: 500,
    });
  });

  it('rejects a checkout without a city', async () => {
    const { service } = createService();

    await expect(
      service.execute({
        ...input,
        delivery: {
          recipientName: 'Ana Perez',
          addressLine1: 'Calle 1',
          phoneNumber: '3001234567',
        },
      }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });
});
