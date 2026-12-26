import { createHash } from 'node:crypto';
import { signIntegrity } from './sign-integrity';

describe('signIntegrity', () => {
  it('hashes reference, amount, currency, expiration and secret', () => {
    const input = {
      reference: 'ref-1',
      amountInCents: 13078500,
      currency: 'COP',
      expiresAt: '2026-12-26T22:10:00.000Z',
      integritySecret: 'integrity-secret',
    };

    expect(signIntegrity(input)).toBe(
      createHash('sha256')
        .update(
          'ref-113078500COP2026-12-26T22:10:00.000Zintegrity-secret',
        )
        .digest('hex'),
    );
  });
});
