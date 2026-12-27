import { jest } from '@jest/globals';
import { QueryFailedError } from 'typeorm';
import { PaymentTransactionConflictError } from '../../ports/payment-store.port';
import { TypeormPaymentStoreAdapter } from './typeorm-payment-store.adapter';

const payment = {
  id: 'payment-1',
  orderId: 'order-1',
  reference: 'ref-1',
  gatewayTransactionId: null,
  amountInCents: 13078500,
  currency: 'COP',
  status: 'PENDING',
  statusMessage: null,
};

describe('TypeormPaymentStoreAdapter', () => {
  it('lists pending payments due for expiration', async () => {
    const adapter = createAdapter({
      find: jest.fn().mockResolvedValue([
        { ...payment, expiresAt: new Date('2026-12-26T22:50:00.000Z') },
      ]),
    });

    await expect(
      adapter.findDuePending(new Date('2026-12-26T22:58:00.000Z')),
    ).resolves.toEqual([
      expect.objectContaining({ reference: 'ref-1', status: 'PENDING' }),
    ]);
  });

  it('returns a payment by reference', async () => {
    const adapter = createAdapter({
      findOne: jest.fn().mockResolvedValue({ ...payment }),
    });

    await expect(adapter.findByReference('ref-1')).resolves.toMatchObject({
      reference: 'ref-1',
      status: 'PENDING',
    });
  });

  it('saves a gateway transaction id once', async () => {
    const save = jest.fn().mockResolvedValue({
      ...payment,
      gatewayTransactionId: 'txn-1',
    });
    const adapter = createAdapter({
      findOne: jest
        .fn()
        .mockResolvedValueOnce({ ...payment })
        .mockResolvedValueOnce(null),
      save,
    });

    await expect(
      adapter.saveGatewayTransactionId('payment-1', 'txn-1'),
    ).resolves.toMatchObject({ gatewayTransactionId: 'txn-1' });
  });

  it('rejects a different transaction id for the same payment', async () => {
    const adapter = createAdapter({
      findOne: jest.fn().mockResolvedValue({
        ...payment,
        gatewayTransactionId: 'txn-1',
      }),
    });

    await expect(
      adapter.saveGatewayTransactionId('payment-1', 'txn-2'),
    ).rejects.toBeInstanceOf(PaymentTransactionConflictError);
  });

  it('finalizes an approved payment and confirms reserved stock', async () => {
    const queries: string[] = [];
    const manager = {
      query: jest.fn(async (sql: string) => {
        queries.push(sql);
        return [[{ id: 'row-1' }], 1];
      }),
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'OrderDetailEntity') {
          return {
            find: jest.fn().mockResolvedValue([
              { productId: 'product-1', quantity: 1 },
            ]),
          };
        }
        return { update: jest.fn().mockResolvedValue(undefined) };
      }),
    };
    const adapter = createAdapter(
      {},
      jest.fn(async (work: (manager: unknown) => Promise<boolean>) => work(manager)),
    );

    await expect(
      adapter.finalize({
        paymentId: 'payment-1',
        orderId: 'order-1',
        status: 'APPROVED',
        statusMessage: 'Aprobada',
        paymentMethodType: 'CARD',
        finalizedAt: new Date('2026-12-26T23:00:00.000Z'),
      }),
    ).resolves.toBe(true);
    expect(queries.some((sql) => sql.includes('reserved_stock = reserved_stock -'))).toBe(
      true,
    );
  });

  it('marks the order expired when the payment expires', async () => {
    const updates: unknown[] = [];
    const manager = {
      query: jest.fn().mockResolvedValue([[{ id: 'row-1' }], 1]),
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'OrderDetailEntity') {
          return {
            find: jest.fn().mockResolvedValue([
              { productId: 'product-1', quantity: 1 },
            ]),
          };
        }
        return {
          update: jest.fn(async (_where: unknown, values: unknown) => {
            updates.push(values);
          }),
        };
      }),
    };
    const adapter = createAdapter(
      {},
      jest.fn(async (work: (manager: unknown) => Promise<boolean>) => work(manager)),
    );

    await expect(
      adapter.finalize({
        paymentId: 'payment-1',
        orderId: 'order-1',
        status: 'EXPIRED',
        statusMessage: 'El pago expiró.',
        paymentMethodType: null,
        finalizedAt: new Date(),
      }),
    ).resolves.toBe(true);
    expect(updates).toContainEqual({ status: 'EXPIRED' });
  });

  it('does nothing when the payment is no longer pending', async () => {
    const manager = {
      query: jest.fn().mockResolvedValue([[], 0]),
      getRepository: jest.fn(),
    };
    const adapter = createAdapter(
      {},
      jest.fn(async (work: (manager: unknown) => Promise<boolean>) => work(manager)),
    );

    await expect(
      adapter.finalize({
        paymentId: 'payment-1',
        orderId: 'order-1',
        status: 'DECLINED',
        statusMessage: null,
        paymentMethodType: null,
        finalizedAt: new Date(),
      }),
    ).resolves.toBe(false);
  });

  it('returns null and restores stock for a declined payment', async () => {
    const missing = createAdapter({
      findOne: jest.fn().mockResolvedValue(null),
    });
    await expect(missing.findByReference('missing')).resolves.toBeNull();

    const queries: string[] = [];
    const manager = {
      query: jest.fn(async (sql: string) => {
        queries.push(sql);
        return [[{ id: 'row-1' }], 1];
      }),
      getRepository: jest.fn((entity: { name: string }) => {
        if (entity.name === 'OrderDetailEntity') {
          return {
            find: jest.fn().mockResolvedValue([
              { productId: 'product-1', quantity: 1 },
            ]),
          };
        }
        return { update: jest.fn().mockResolvedValue(undefined) };
      }),
    };
    const adapter = createAdapter(
      {},
      jest.fn(async (work: (manager: unknown) => Promise<boolean>) => work(manager)),
    );

    await expect(
      adapter.finalize({
        paymentId: 'payment-1',
        orderId: 'order-1',
        status: 'DECLINED',
        statusMessage: 'Rechazada',
        paymentMethodType: 'CARD',
        finalizedAt: new Date(),
      }),
    ).resolves.toBe(true);
    expect(
      queries.some((sql) => sql.includes('available_stock = available_stock +')),
    ).toBe(true);
  });

  it('rejects a transaction id owned by another payment', async () => {
    const adapter = createAdapter({
      findOne: jest
        .fn()
        .mockResolvedValueOnce({ ...payment })
        .mockResolvedValueOnce({ ...payment, id: 'payment-2' }),
    });

    await expect(
      adapter.saveGatewayTransactionId('payment-1', 'txn-1'),
    ).rejects.toBeInstanceOf(PaymentTransactionConflictError);
  });

  it('maps a unique transaction id violation', async () => {
    const adapter = createAdapter({
      findOne: jest
        .fn()
        .mockResolvedValueOnce({ ...payment })
        .mockResolvedValueOnce(null),
      save: jest.fn().mockRejectedValue(
        new QueryFailedError('update', [], { code: '23505' } as never),
      ),
    });

    await expect(
      adapter.saveGatewayTransactionId('payment-1', 'txn-1'),
    ).rejects.toBeInstanceOf(PaymentTransactionConflictError);
  });
});

function createAdapter(
  repository: {
    findOne?: unknown;
    find?: unknown;
    save?: unknown;
  },
  transaction?: unknown,
) {
  return new TypeormPaymentStoreAdapter({
    getRepository: () => repository,
    transaction: transaction ?? jest.fn(),
  } as never);
}
