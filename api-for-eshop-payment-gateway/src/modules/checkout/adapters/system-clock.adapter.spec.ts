import { SystemClockAdapter } from './system-clock.adapter';

describe('SystemClockAdapter', () => {
  it('returns the current date', () => {
    const before = Date.now();
    const now = new SystemClockAdapter().now().getTime();
    expect(now).toBeGreaterThanOrEqual(before);
  });
});
