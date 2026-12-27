export const paymentClockPort = 'PaymentClockPort';

export interface PaymentClockPort {
  now(): Date;
}
