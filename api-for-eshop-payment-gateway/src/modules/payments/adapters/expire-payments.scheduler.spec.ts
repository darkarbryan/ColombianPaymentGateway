import { jest } from '@jest/globals';
import { ExpirePaymentsScheduler } from './expire-payments.scheduler';

describe('ExpirePaymentsScheduler', () => {
  it('runs the due expiration use case', async () => {
    const expirePaymentsService = {
      executeDue: jest.fn().mockResolvedValue(undefined),
    };
    const scheduler = new ExpirePaymentsScheduler(
      expirePaymentsService as never,
    );

    await scheduler.execute();
    expect(expirePaymentsService.executeDue).toHaveBeenCalled();
  });
});
