export const paymentGatewayPort = 'PaymentGatewayPort';

export enum GatewayPaymentStatus {
  pending = 'PENDING',
  approved = 'APPROVED',
  declined = 'DECLINED',
  voided = 'VOIDED',
  error = 'ERROR',
}

export type GatewayTransaction = {
  id: string;
  reference: string;
  status: GatewayPaymentStatus;
  statusMessage: string | null;
  amountInCents: number;
  currency: string;
  paymentMethodType: string | null;
};

export class PaymentGatewayRequestError extends Error {
  constructor(
    message: string,
    readonly notFound = false,
  ) {
    super(message);
    this.name = 'PaymentGatewayRequestError';
  }
}

export interface PaymentGatewayPort {
  findTransaction(transactionId: string): Promise<GatewayTransaction>;
}
