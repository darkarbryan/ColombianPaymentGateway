import { jest } from '@jest/globals';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import { GetHealthService } from './get-health.service';

describe('GetHealthService', () => {
  it('returns ok when the database responds', async () => {
    const service = new GetHealthService({ ping: jest.fn().mockResolvedValue(undefined) });

    await expect(service.execute()).resolves.toEqual({ status: 'ok' });
  });

  it('returns a generic unavailable error when the database fails', async () => {
    const service = new GetHealthService({
      ping: jest.fn().mockRejectedValue(new Error('connection lost')),
    });

    await expect(service.execute()).rejects.toMatchObject({
      code: errorCodes.serviceUnavailable,
      clientMessage: clientMessages.serviceUnavailable,
    });
    await expect(service.execute()).rejects.toBeInstanceOf(AppError);
  });

  it('uses a fallback technical message when the failure is not an Error', async () => {
    const service = new GetHealthService({
      ping: jest.fn().mockRejectedValue('down'),
    });

    await expect(service.execute()).rejects.toMatchObject({
      technicalMessage: 'Database health check failed',
    });
  });
});
