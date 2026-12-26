export const checkoutCredentialsPort = 'CheckoutCredentialsPort';

export interface CheckoutCredentialsPort {
  publicKey(): string;
  integritySecret(): string;
}
