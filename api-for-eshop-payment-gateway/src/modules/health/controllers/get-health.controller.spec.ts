import { jest } from '@jest/globals';
import { GetHealthController } from './get-health.controller';

describe('GetHealthController', () => {
  it('delegates to the health service', async () => {
    const service = { execute: jest.fn().mockResolvedValue({ status: 'ok' }) };
    const controller = new GetHealthController(service as never);

    await expect(controller.execute()).resolves.toEqual({ status: 'ok' });
  });
});
