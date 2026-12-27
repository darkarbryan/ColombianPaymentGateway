import { PaymentStatus } from '../adapters/persistence/payment.entity';

export const paymentStorePort = 'PaymentStorePort';

export class PaymentTransactionConflictError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PaymentTransactionConflictError';
  }
}

export type StoredPayment = {
  id: string;
  orderId: string;
  reference: string;
  gatewayTransactionId: string | null;
  amountInCents: number;
  currency: string;
  status: PaymentStatus;
  statusMessage: string | null;
  expiresAt: Date;
};

export type FinalizePaymentInput = {
  paymentId: string;
  orderId: string;
  status: Exclude<PaymentStatus, PaymentStatus.pending>;
  statusMessage: string | null;
  paymentMethodType: string | null;
  finalizedAt: Date;
};

export interface PaymentStorePort {
  findByReference(reference: string): Promise<StoredPayment | null>;
  findDuePending(cutoff: Date): Promise<StoredPayment[]>;
  saveGatewayTransactionId(
    paymentId: string,
    gatewayTransactionId: string,
  ): Promise<StoredPayment>;
  finalize(input: FinalizePaymentInput): Promise<boolean>;
}
