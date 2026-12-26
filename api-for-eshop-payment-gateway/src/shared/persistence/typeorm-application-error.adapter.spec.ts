import { jest } from '@jest/globals';
import { TypeormApplicationErrorAdapter } from './typeorm-application-error.adapter';

describe('TypeormApplicationErrorAdapter', () => {
  it('inserts the application error row', async () => {
    const insert = jest.fn(async () => undefined);
    const adapter = new TypeormApplicationErrorAdapter({ insert } as never);

    await adapter.save({
      correlationId: 'corr-1',
      operation: 'GET /api/v1/health',
      internalCode: 'SERVICE_UNAVAILABLE',
      message: 'connect refused',
      detail: 'stack',
    });

    expect(insert).toHaveBeenCalledWith({
      correlationId: 'corr-1',
      operation: 'GET /api/v1/health',
      internalCode: 'SERVICE_UNAVAILABLE',
      message: 'connect refused',
      detail: 'stack',
      paymentReference: null,
    });
  });
});
