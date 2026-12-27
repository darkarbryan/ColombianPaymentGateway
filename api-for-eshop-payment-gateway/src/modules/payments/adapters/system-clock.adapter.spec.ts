import { PaymentSystemClockAdapter } from './system-clock.adapter';

describe('PaymentSystemClockAdapter', () => {
  it('returns the current date', () => {
    const before = Date.now();
    expect(new PaymentSystemClockAdapter().now().getTime()).toBeGreaterThanOrEqual(
      before,
    );
  });
});
