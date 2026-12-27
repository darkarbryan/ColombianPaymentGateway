import { apiGet, apiPatch } from '../../infrastructure/http/api-client';
import type { PaymentStatus } from './payment-status';

export type PaymentView = {
  reference: string;
  status: PaymentStatus | string;
  statusMessage: string | null;
  amountInCents: number;
  currency: string;
};

export function registerPaymentTransaction(
  reference: string,
  gatewayTransactionId: string,
) {
  return apiPatch<{
    reference: string;
    gatewayTransactionId: string;
    status: string;
  }>(`/api/v1/payments/${reference}`, { gatewayTransactionId });
}

export function getPayment(reference: string) {
  return apiGet<PaymentView>(`/api/v1/payments/${reference}`);
}
