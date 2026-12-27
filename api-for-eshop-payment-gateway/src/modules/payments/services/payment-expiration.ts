/** Grace period applied after expiresAt before a pending payment can expire. */
export const paymentExpirationGraceSeconds = 120;

export function expirationCutoff(now: Date): Date {
  return new Date(now.getTime() - paymentExpirationGraceSeconds * 1000);
}

export function isDueForExpiration(expiresAt: Date, now: Date): boolean {
  return expiresAt.getTime() <= expirationCutoff(now).getTime();
}
