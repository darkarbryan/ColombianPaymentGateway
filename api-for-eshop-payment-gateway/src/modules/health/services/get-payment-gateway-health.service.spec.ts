import { jest } from '@jest/globals';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import { GetPaymentGatewayHealthService } from './get-payment-gateway-health.service';

describe('GetPaymentGatewayHealthService', () => {
  it('returns ok when the payment provider responds', async () => {
    const service = new GetPaymentGatewayHealthService({
      ping: jest.fn().mockResolvedValue(undefined),
    });

    await expect(service.execute()).resolves.toEqual({ status: 'ok' });
  });

  it('asks the client to retry later when the payment provider fails', async () => {
    const service = new GetPaymentGatewayHealthService({
      ping: jest.fn().mockRejectedValue(new Error('gateway timeout')),
    });

    await expect(service.execute()).rejects.toMatchObject({
      code: errorCodes.paymentProviderUnavailable,
      clientMessage: clientMessages.paymentProviderUnavailable,
    });
  });

  it('uses a fallback technical message when the failure is not an Error', async () => {
    const service = new GetPaymentGatewayHealthService({
      ping: jest.fn().mockRejectedValue('down'),
    });

    await expect(service.execute()).rejects.toMatchObject({
      technicalMessage: 'Payment gateway health check failed',
    });
  });
});
