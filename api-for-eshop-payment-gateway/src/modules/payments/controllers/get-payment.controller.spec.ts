import { jest } from '@jest/globals';
import { GetPaymentController } from './get-payment.controller';

describe('GetPaymentController', () => {
  it('delegates the payment reference to the service', async () => {
    const payment = { reference: 'ref-1', status: 'PENDING' };
    const service = { execute: jest.fn().mockResolvedValue(payment) };
    const controller = new GetPaymentController(service as never);

    await expect(controller.execute('ref-1')).resolves.toEqual(payment);
    expect(service.execute).toHaveBeenCalledWith('ref-1');
  });
});
