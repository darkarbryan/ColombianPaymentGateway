import { jest } from '@jest/globals';
import { RecordApplicationErrorService } from './record-application-error.service';
import type { ApplicationErrorPort } from '../persistence/application-error.port';

describe('RecordApplicationErrorService', () => {
  const originalPrivateKey = process.env.PAYMENT_GATEWAY_PRIVATE_KEY;

  afterEach(() => {
    process.env.PAYMENT_GATEWAY_PRIVATE_KEY = originalPrivateKey;
  });

  it('stores the failure and redacts secrets', async () => {
    process.env.PAYMENT_GATEWAY_PRIVATE_KEY = 'private-secret';
    const save = jest.fn(async () => undefined);
    const service = new RecordApplicationErrorService({
      save,
    } as ApplicationErrorPort);

    await service.execute({
      correlationId: 'corr-1',
      operation: 'GET /api/v1/health',
      internalCode: 'INTERNAL_ERROR',
      message: 'failed with private-secret',
      detail: 'stack private-secret',
    });

    expect(save).toHaveBeenCalledWith({
      correlationId: 'corr-1',
      operation: 'GET /api/v1/health',
      internalCode: 'INTERNAL_ERROR',
      message: 'failed with [redacted]',
      detail: 'stack [redacted]',
      paymentReference: null,
    });
  });

  it('does not throw when the failure cannot be stored', async () => {
    const service = new RecordApplicationErrorService({
      save: async () => {
        throw new Error('database down');
      },
    });

    await expect(
      service.execute({
        correlationId: 'corr-2',
        operation: 'GET /api/v1/missing',
        internalCode: 'NOT_FOUND',
        message: 'missing',
        detail: 'missing',
      }),
    ).resolves.toBeUndefined();
  });
});
