import { jest } from '@jest/globals';
import { QueryFailedError } from 'typeorm';
import {
  DuplicateOrderRequestError,
  InsufficientStockError,
} from '../../ports/checkout-store.port';
import { TypeormCheckoutStoreAdapter } from './typeorm-checkout-store.adapter';

const createInput = {
  orderRequestKey: 'key-1',
  customer: {
    fullName: 'Ana Perez',
    email: 'ana@example.com',
    phoneNumber: '3001234567',
    legalIdType: 'CC',
    legalId: '123',
  },
  items: [
    {
      productId: 'product-b',
      productName: 'B',
      quantity: 1,
      unitPriceInCents: 100,
      subtotalInCents: 100,
      taxRate: 1900,
      taxInCents: 16,
    },
    {
      productId: 'product-a',
      productName: 'A',
      quantity: 2,
      unitPriceInCents: 100,
      subtotalInCents: 200,
      taxRate: 1900,
      taxInCents: 32,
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
  currency: 'COP',
  subtotalInCents: 300,
  baseFeeInCents: 0,
  taxRate: 1900,
  taxInCents: 48,
  totalInCents: 1000300,
  reference: 'ref-1',
  paymentGatewayConfigurationId: 'config-1',
  expiresAt: new Date('2026-12-26T22:10:00.000Z'),
};

describe('TypeormCheckoutStoreAdapter', () => {
  it('returns null when the order request key is unknown', async () => {
    const adapter = createAdapter({
      orders: { findOne: jest.fn().mockResolvedValue(null) },
    });

    await expect(adapter.findByOrderRequestKey('missing')).resolves.toBeNull();
  });

  it('loads a stored checkout', async () => {
    const adapter = createAdapter({
      orders: {
        findOne: jest.fn().mockResolvedValue({
          id: 'order-1',
          customerId: 'customer-1',
          orderRequestKey: 'key-1',
          taxInCents: 1900000,
        }),
      },
      customers: {
        findOne: jest.fn().mockResolvedValue(createInput.customer),
      },
      details: {
        find: jest.fn().mockResolvedValue(createInput.items),
      },
      deliveries: {
        findOne: jest.fn().mockResolvedValue(createInput.delivery),
      },
      payments: {
        findOne: jest.fn().mockResolvedValue({
          reference: 'ref-1',
          amountInCents: 13078500,
          currency: 'COP',
          expiresAt: createInput.expiresAt,
        }),
      },
    });

    await expect(adapter.findByOrderRequestKey('key-1')).resolves.toMatchObject({
      orderRequestKey: 'key-1',
      payment: { reference: 'ref-1', taxInCents: 1900000 },
    });
  });

  it('returns the active gateway configuration', async () => {
    const adapter = createAdapter({
      configurations: {
        findOne: jest.fn().mockResolvedValue({
          id: 'config-1',
          transactionTimeAliveSeconds: 600,
        }),
      },
    });

    await expect(adapter.findActiveGatewayConfiguration()).resolves.toEqual({
      id: 'config-1',
      transactionTimeAliveSeconds: 600,
    });
  });

  it('creates the checkout and reserves stock in product order', async () => {
    const reserved: string[] = [];
    const manager = {
      query: jest.fn(async (sql: string, params: unknown[]) => {
        if (sql.includes('INSERT INTO customer')) {
          return [{ id: 'customer-1' }];
        }
        reserved.push(String(params[1]));
        return [[{ id: 'stock-1' }], 1];
      }),
      getRepository: jest.fn(() => ({
        save: jest.fn().mockResolvedValue({ id: 'order-1' }),
      })),
    };
    const adapter = createAdapter({
      transaction: jest.fn(async (work: (manager: unknown) => Promise<void>) => {
        await work(manager);
      }),
      orders: {
        findOne: jest.fn().mockResolvedValue({
          id: 'order-1',
          customerId: 'customer-1',
          orderRequestKey: 'key-1',
          taxInCents: 48,
        }),
      },
      customers: { findOne: jest.fn().mockResolvedValue(createInput.customer) },
      details: { find: jest.fn().mockResolvedValue(createInput.items) },
      deliveries: { findOne: jest.fn().mockResolvedValue(createInput.delivery) },
      payments: {
        findOne: jest.fn().mockResolvedValue({
          reference: 'ref-1',
          amountInCents: 1000300,
          currency: 'COP',
          expiresAt: createInput.expiresAt,
        }),
      },
    });

    await expect(adapter.create(createInput)).resolves.toMatchObject({
      payment: { reference: 'ref-1' },
    });
    expect(reserved).toEqual(['product-a', 'product-b']);
  });

  it('rolls back when stock is insufficient', async () => {
    const manager = {
      query: jest.fn(async (sql: string) => {
        if (sql.includes('INSERT INTO customer')) {
          return [{ id: 'customer-1' }];
        }
        return [[], 0];
      }),
      getRepository: jest.fn(() => ({
        save: jest.fn().mockResolvedValue({ id: 'order-1' }),
      })),
    };
    const adapter = createAdapter({
      transaction: jest.fn(async (work: (manager: unknown) => Promise<void>) => {
        await work(manager);
      }),
    });

    await expect(adapter.create(createInput)).rejects.toBeInstanceOf(
      InsufficientStockError,
    );
  });

  it('maps a unique order request key to a duplicate error', async () => {
    const adapter = createAdapter({
      transaction: jest.fn().mockRejectedValue(
        new QueryFailedError('insert', [], {
          code: '23505',
        } as never),
      ),
    });

    await expect(adapter.create(createInput)).rejects.toBeInstanceOf(
      DuplicateOrderRequestError,
    );
  });
});

function createAdapter(overrides: {
  transaction?: unknown;
  orders?: { findOne: unknown };
  customers?: { findOne: unknown };
  details?: { find: unknown };
  deliveries?: { findOne: unknown };
  payments?: { findOne: unknown };
  configurations?: { findOne: unknown };
}) {
  const repositories = {
    OrderEntity: overrides.orders ?? { findOne: jest.fn() },
    CustomerEntity: overrides.customers ?? { findOne: jest.fn() },
    OrderDetailEntity: overrides.details ?? { find: jest.fn() },
    DeliveryEntity: overrides.deliveries ?? { findOne: jest.fn() },
    PaymentEntity: overrides.payments ?? { findOne: jest.fn() },
    PaymentGatewayConfigurationEntity: overrides.configurations ?? {
      findOne: jest.fn(),
    },
  };

  return new TypeormCheckoutStoreAdapter({
    transaction: overrides.transaction ?? jest.fn(),
    getRepository: (entity: { name: string }) =>
      repositories[entity.name as keyof typeof repositories],
  } as never);
}
