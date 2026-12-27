import { jest } from '@jest/globals';
import { RegisterPaymentTransactionController } from './register-payment-transaction.controller';

describe('RegisterPaymentTransactionController', () => {
  it('delegates the reference and body to the service', async () => {
    const result = { reference: 'ref-1', gatewayTransactionId: 'txn-1' };
    const service = { execute: jest.fn().mockResolvedValue(result) };
    const controller = new RegisterPaymentTransactionController(service as never);
    const body = { gatewayTransactionId: 'txn-1' };

    await expect(controller.execute('ref-1', body)).resolves.toEqual(result);
    expect(service.execute).toHaveBeenCalledWith('ref-1', body);
  });
});
