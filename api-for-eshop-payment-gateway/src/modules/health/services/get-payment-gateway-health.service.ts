import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import {
  paymentGatewayHealthPort,
  type PaymentGatewayHealthPort,
} from '../ports/payment-gateway-health.port';

@Injectable()
export class GetPaymentGatewayHealthService {
  constructor(
    @Inject(paymentGatewayHealthPort)
    private readonly paymentGatewayHealth: PaymentGatewayHealthPort,
  ) {}

  async execute(): Promise<{ status: 'ok' }> {
    try {
      await this.paymentGatewayHealth.ping();
      return { status: 'ok' };
    } catch (error) {
      throw new AppError(
        errorCodes.paymentProviderUnavailable,
        clientMessages.paymentProviderUnavailable,
        503,
        error instanceof Error
          ? error.message
          : 'Payment gateway health check failed',
      );
    }
  }
}
