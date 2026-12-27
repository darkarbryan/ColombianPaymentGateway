import { ApiClientError, apiPost } from '../../infrastructure/http/api-client';
import type { DeliveryDetails } from './checkout-types';

export type CheckoutWidgetView = {
  reference: string;
  amountInCents: number;
  currency: string;
  integritySignature: string;
  publicKey: string;
  expiresAt: string;
  taxInCents: number;
};

export type CreateCheckoutInput = {
  orderRequestKey: string;
  productId: string;
  quantity: number;
  delivery: DeliveryDetails;
};

/** Creates the pending checkout and returns the widget payload. */
export async function createCheckout(
  input: CreateCheckoutInput,
): Promise<CheckoutWidgetView> {
  return apiPost<CheckoutWidgetView>('/api/v1/checkouts', {
    orderRequestKey: input.orderRequestKey,
    items: [{ productId: input.productId, quantity: input.quantity }],
    customer: {
      fullName: input.delivery.fullName,
      email: input.delivery.email,
      phoneNumber: input.delivery.phoneNumber,
      legalIdType: input.delivery.legalIdType,
      legalId: input.delivery.legalId,
    },
    delivery: {
      recipientName: input.delivery.recipientName,
      addressLine1: input.delivery.addressLine1,
      addressLine2: input.delivery.addressLine2 || undefined,
      phoneNumber: input.delivery.phoneNumber,
      cityId: input.delivery.cityId,
    },
  });
}

export function checkoutErrorMessage(error: unknown): string {
  return error instanceof ApiClientError
    ? error.message
    : 'No pudimos completar la operación. Intenta más tarde.';
}
