import { jest } from '@jest/globals';
import { GetPaymentGatewayHealthController } from './get-payment-gateway-health.controller';

describe('GetPaymentGatewayHealthController', () => {
  it('delegates to the payment gateway health service', async () => {
    const service = { execute: jest.fn().mockResolvedValue({ status: 'ok' }) };
    const controller = new GetPaymentGatewayHealthController(service as never);

    await expect(controller.execute()).resolves.toEqual({ status: 'ok' });
  });
});
