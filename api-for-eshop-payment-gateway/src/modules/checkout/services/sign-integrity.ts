import { createHash } from 'node:crypto';

/** Builds the widget integrity signature from server-side payment data. */
export function signIntegrity(input: {
  reference: string;
  amountInCents: number;
  currency: string;
  expiresAt: string;
  integritySecret: string;
}): string {
  const payload = `${input.reference}${input.amountInCents}${input.currency}${input.expiresAt}${input.integritySecret}`;
  return createHash('sha256').update(payload).digest('hex');
}
