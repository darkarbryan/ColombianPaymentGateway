import { jest } from '@jest/globals';
import { errorCodes } from '../../../shared/errors/error-codes';
import { PaymentGatewayRequestError } from '../ports/payment-gateway.port';
import { GetPaymentService } from './get-payment.service';

const pending = {
  id: 'payment-1',
  orderId: 'order-1',
  reference: 'ref-1',
  gatewayTransactionId: 'txn-1',
  amountInCents: 13078500,
  currency: 'COP',
  status: 'PENDING' as const,
  statusMessage: null,
  expiresAt: new Date('2026-12-26T23:10:00.000Z'),
};

function createService(overrides: {
  payments?: Record<string, unknown>;
  gateway?: Record<string, unknown>;
  expire?: Record<string, unknown>;
} = {}) {
  const payments = {
    findByReference: jest.fn().mockResolvedValue(pending),
    finalize: jest.fn().mockResolvedValue(true),
    ...overrides.payments,
  };
  const gateway = {
    findTransaction: jest.fn().mockResolvedValue({
      id: 'txn-1',
      reference: 'ref-1',
      status: 'APPROVED',
      statusMessage: 'Aprobada',
      amountInCents: 13078500,
      currency: 'COP',
      paymentMethodType: 'CARD',
    }),
    ...overrides.gateway,
  };
  const expire = {
    execute: jest.fn().mockResolvedValue({ ...pending, status: 'EXPIRED' }),
    ...overrides.expire,
  };
  const service = new GetPaymentService(
    payments as never,
    gateway as never,
    { now: () => new Date('2026-12-26T23:00:00.000Z') },
    expire as never,
  );
  return { service, payments, gateway, expire };
}

describe('GetPaymentService', () => {
  it('finalizes an approved payment', async () => {
    const approved = {
      ...pending,
      status: 'APPROVED' as const,
      statusMessage: 'Aprobada',
    };
    const { service, payments } = createService({
      payments: {
        findByReference: jest
          .fn()
          .mockResolvedValueOnce(pending)
          .mockResolvedValueOnce(approved),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'APPROVED',
      statusMessage: 'Aprobada',
    });
    expect(payments.finalize).toHaveBeenCalledWith(
      expect.objectContaining({ status: 'APPROVED' }),
    );
  });

  it('finalizes declined and error payments', async () => {
    for (const status of ['DECLINED', 'ERROR'] as const) {
      const { service, payments } = createService({
        gateway: {
          findTransaction: jest.fn().mockResolvedValue({
            id: 'txn-1',
            reference: 'ref-1',
            status,
            statusMessage: 'Rechazada',
            amountInCents: 13078500,
            currency: 'COP',
            paymentMethodType: 'CARD',
          }),
        },
        payments: {
          findByReference: jest
            .fn()
            .mockResolvedValueOnce(pending)
            .mockResolvedValueOnce({ ...pending, status, statusMessage: 'Rechazada' }),
        },
      });

      await expect(service.execute('ref-1')).resolves.toMatchObject({ status });
      expect(payments.finalize).toHaveBeenCalledWith(
        expect.objectContaining({ status }),
      );
    }
  });

  it('does not query the gateway again after the payment is final', async () => {
    const { service, gateway, payments } = createService({
      payments: {
        findByReference: jest.fn().mockResolvedValue({
          ...pending,
          status: 'APPROVED',
        }),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'APPROVED',
    });
    expect(gateway.findTransaction).not.toHaveBeenCalled();
    expect(payments.finalize).not.toHaveBeenCalled();
  });

  it('keeps the payment pending when the gateway query fails', async () => {
    const { service, payments } = createService({
      gateway: {
        findTransaction: jest
          .fn()
          .mockRejectedValue(new PaymentGatewayRequestError('network')),
      },
    });

    await expect(service.execute('ref-1')).rejects.toMatchObject({
      code: errorCodes.paymentProviderUnavailable,
      statusCode: 503,
    });
    expect(payments.finalize).not.toHaveBeenCalled();
  });

  it('returns pending when the gateway is still processing', async () => {
    const { service, payments } = createService({
      gateway: {
        findTransaction: jest.fn().mockResolvedValue({
          id: 'txn-1',
          reference: 'ref-1',
          status: 'PENDING',
          statusMessage: null,
          amountInCents: 13078500,
          currency: 'COP',
          paymentMethodType: 'CARD',
        }),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'PENDING',
    });
    expect(payments.finalize).not.toHaveBeenCalled();
  });

  it('returns the local payment when no transaction id is registered', async () => {
    const { service, gateway } = createService({
      payments: {
        findByReference: jest.fn().mockResolvedValue({
          ...pending,
          gatewayTransactionId: null,
        }),
      },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'PENDING',
    });
    expect(gateway.findTransaction).not.toHaveBeenCalled();
  });

  it('maps a missing gateway transaction', async () => {
    const { service } = createService({
      gateway: {
        findTransaction: jest
          .fn()
          .mockRejectedValue(new PaymentGatewayRequestError('missing', true)),
      },
    });

    await expect(service.execute('ref-1')).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it('rejects a missing payment and a mismatched gateway transaction', async () => {
    const missing = createService({
      payments: { findByReference: jest.fn().mockResolvedValue(null) },
    });
    await expect(missing.service.execute('ref-1')).rejects.toMatchObject({
      statusCode: 404,
    });

    const mismatch = createService({
      gateway: {
        findTransaction: jest.fn().mockResolvedValue({
          id: 'txn-1',
          reference: 'other',
          status: 'APPROVED',
          statusMessage: null,
          amountInCents: 13078500,
          currency: 'COP',
          paymentMethodType: 'CARD',
        }),
      },
    });
    await expect(mismatch.service.execute('ref-1')).rejects.toMatchObject({
      statusCode: 503,
    });
    expect(mismatch.payments.finalize).not.toHaveBeenCalled();
  });

  it('expires a pending payment after the grace period', async () => {
    const due = {
      ...pending,
      expiresAt: new Date('2026-12-26T22:50:00.000Z'),
    };
    const { service, expire, gateway } = createService({
      payments: { findByReference: jest.fn().mockResolvedValue(due) },
    });

    await expect(service.execute('ref-1')).resolves.toMatchObject({
      status: 'EXPIRED',
    });
    expect(expire.execute).toHaveBeenCalledWith('ref-1');
    expect(gateway.findTransaction).not.toHaveBeenCalled();
  });
});
