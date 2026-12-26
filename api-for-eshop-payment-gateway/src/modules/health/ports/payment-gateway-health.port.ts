export const paymentGatewayHealthPort = Symbol('paymentGatewayHealthPort');

export interface PaymentGatewayHealthPort {
  ping(): Promise<void>;
}
