export type WidgetCheckoutInput = {
  publicKey: string;
  currency: string;
  amountInCents: number;
  reference: string;
  integritySignature: string;
  expiresAt: string;
  taxInCents: number;
};

export type WidgetCheckoutResult = {
  transactionId: string | null;
};

export type PaymentWidget = {
  open(input: WidgetCheckoutInput): Promise<WidgetCheckoutResult>;
};
