import {
  expirationCutoff,
  isDueForExpiration,
  paymentExpirationGraceSeconds,
} from './payment-expiration';

describe('payment expiration', () => {
  it('waits for the 120 second grace period', () => {
    const now = new Date('2026-12-26T23:00:00.000Z');
    expect(paymentExpirationGraceSeconds).toBe(120);
    expect(expirationCutoff(now).toISOString()).toBe('2026-12-26T22:58:00.000Z');
    expect(
      isDueForExpiration(new Date('2026-12-26T22:58:00.000Z'), now),
    ).toBe(true);
    expect(
      isDueForExpiration(new Date('2026-12-26T22:58:01.000Z'), now),
    ).toBe(false);
  });
});
