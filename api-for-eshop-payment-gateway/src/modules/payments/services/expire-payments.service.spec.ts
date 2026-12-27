import { jest } from '@jest/globals';
import { ExpirePaymentsService } from './expire-payments.service';

const duePayment = {
  id: 'payment-1',
  orderId: 'order-1',
  reference: 'ref-1',
  gatewayTransactionId: null,
  amountInCents: 13078500,
  currency: 'COP',
  status: 'PENDING' as const,
  statusMessage: null,
  expiresAt: new Date('2026-12-26T22:50:00.000Z'),
};

function createService(overrides: {
  payments?: Record<string, unknown>;
  gateway?: Record<string, unknown>;
} = {}) {
  const payments = {
    findByReference: jest.fn().mockResolvedValue(duePayment),
    findDuePending: jest.fn().mockResolvedValue([duePayment]),
    finalize: jest.fn().mockResolvedValue(true),
    ...overrides.payments,
  };
  const gateway = {
    findTransaction: jest.fn(),
    ...overrides.gateway,
  };
  const service = new ExpirePaymentsService(
    payments as never,
    gateway as never,
    { now: () => new Date('2026-12-26T23:00:00.000Z') },
  );
  return { service, payments, gateway };
}

describe('ExpirePaymentsService', () => {
  it('expires a due pending payment and restores through finalize', async () => {
    const { service, payments } = createService({
      payments: {
        findByReference: jest
          .fn()
          .mockResolvedValueOnce(duePayment)
          .mockResolvedValueOnce({ ...duePayment, status: 'EXPIRED' }),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'EXPIRED',
    });
    expect(payments.finalize).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'EXPIRED' }),
    );
  });

  it('applies an approval found before expiring', async () => {
    const withTransaction = {
      ...duePayment,
      gatewayTransactionId: 'txn-1',
    };
    const { service, payments } = createService({
      payments: {
        findByReference: jest
          .fn()
          .mockResolvedValueOnce(withTransaction)
          .mockResolvedValueOnce({ ...withTransaction, status: 'APPROVED' }),
      },
      gateway: {
        findTransaction: jest.fn().mockResolvedValue({
          id: 'txn-1',
          reference: 'ref-1',
          status: 'APPROVED',
          statusMessage: 'Aprobada',
          amountInCents: 13078500,
          currency: 'COP',
          paymentMethodType: 'CARD',
        }),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'APPROVED',
    });
    expect(payments.finalize).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'APPROVED' }),
    );
  });

  it('does nothing when the payment is no longer pending', async () => {
    const { service, payments } = createService({
      payments: {
        findByReference: jest.fn().mockResolvedValue({
          ...duePayment,
          status: 'EXPIRED',
        }),
        findDuePending: jest.fn().mockResolvedValue([
          { ...duePayment, status: 'EXPIRED' },
        ]),
      },
    });

    await service.execute('ref-1');
    await service.executeDue();
    expect(payments.finalize).not.toHaveBeenCalled();
  });

  it('leaves a due payment pending when the gateway query fails', async () => {
    const { service, payments } = createService({
      payments: {
        findDuePending: jest.fn().mockResolvedValue([
          { ...duePayment, gatewayTransactionId: 'txn-1' },
        ]),
      },
      gateway: {
        findTransaction: jest.fn().mockRejectedValue(new Error('network')),
      },
    });

    await expect(service.executeDue()).resolves.toBeUndefined();
    expect(payments.finalize).not.toHaveBeenCalled();
  });
});
