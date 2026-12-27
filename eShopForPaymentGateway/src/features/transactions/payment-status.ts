export enum PaymentStatus {
  pending = 'PENDING',
  approved = 'APPROVED',
  declined = 'DECLINED',
  voided = 'VOIDED',
  error = 'ERROR',
  expired = 'EXPIRED',
}

export const paymentStatusLabels: Record<PaymentStatus, string> = {
  [PaymentStatus.pending]: 'Estamos confirmando el pago.',
  [PaymentStatus.approved]: 'Pago aprobado',
  [PaymentStatus.declined]: 'Pago rechazado',
  [PaymentStatus.voided]: 'Pago anulado',
  [PaymentStatus.error]: 'El pago tuvo un error',
  [PaymentStatus.expired]: 'El pago expiró',
};

export function isPaymentStatus(value: string): value is PaymentStatus {
  return Object.values(PaymentStatus).includes(value as PaymentStatus);
}
