import { jest } from '@jest/globals';
import { errorCodes } from '../../../shared/errors/error-codes';
import { PaymentTransactionConflictError } from '../ports/payment-store.port';
import { RegisterPaymentTransactionService } from './register-payment-transaction.service';

describe('RegisterPaymentTransactionService', () => {
  it('stores the gateway transaction id', async () => {
    const payments = {
      findByReference: jest.fn().mockResolvedValue({
        id: 'payment-1',
        reference: 'ref-1',
        status: 'PENDING',
      }),
      saveGatewayTransactionId: jest.fn().mockResolvedValue({
        reference: 'ref-1',
        gatewayTransactionId: 'txn-1',
        status: 'PENDING',
      }),
    };
    const service = new RegisterPaymentTransactionService(payments as never);

    await expect(
      service.execute('ref-1', { gatewayTransactionId: 'txn-1' }),
    ).resolves.toEqual({
      reference: 'ref-1',
      gatewayTransactionId: 'txn-1',
      status: 'PENDING',
    });
  });

  it('rejects a missing payment and a conflicting transaction id', async () => {
    const missing = new RegisterPaymentTransactionService({
      findByReference: jest.fn().mockResolvedValue(null),
    } as never);
    await expect(
      missing.execute('ref-1', { gatewayTransactionId: 'txn-1' }),
    ).rejects.toMatchObject({ statusCode: 404 });

    const conflict = new RegisterPaymentTransactionService({
      findByReference: jest.fn().mockResolvedValue({ id: 'payment-1' }),
      saveGatewayTransactionId: jest
        .fn()
        .mockRejectedValue(new PaymentTransactionConflictError('conflict')),
    } as never);
    await expect(
      conflict.execute('ref-1', { gatewayTransactionId: 'txn-2' }),
    ).rejects.toMatchObject({
      code: errorCodes.paymentTransactionConflict,
      statusCode: 409,
    });

    const unexpected = new RegisterPaymentTransactionService({
      findByReference: jest.fn().mockResolvedValue({ id: 'payment-1' }),
      saveGatewayTransactionId: jest.fn().mockRejectedValue(new Error('db')),
    } as never);
    await expect(
      unexpected.execute('ref-1', { gatewayTransactionId: 'txn-1' }),
    ).rejects.toThrow('db');
  });
});
