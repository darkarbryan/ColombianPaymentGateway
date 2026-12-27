import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import type { RegisterPaymentTransactionDto } from '../dto/register-payment-transaction.dto';
import {
  paymentStorePort,
  PaymentTransactionConflictError,
  type PaymentStorePort,
} from '../ports/payment-store.port';

export type RegisteredPaymentView = {
  reference: string;
  gatewayTransactionId: string;
  status: string;
};

@Injectable()
export class RegisterPaymentTransactionService {
  constructor(
    @Inject(paymentStorePort)
    private readonly payments: PaymentStorePort,
  ) {}

  async execute(
    reference: string,
    input: RegisterPaymentTransactionDto,
  ): Promise<RegisteredPaymentView> {
    const payment = await this.payments.findByReference(reference);
    if (!payment) {
      throw new AppError(
        errorCodes.notFound,
        clientMessages.notFound,
        404,
        `Payment ${reference} was not found`,
      );
    }

    try {
      const saved = await this.payments.saveGatewayTransactionId(
        payment.id,
        input.gatewayTransactionId,
      );
      return {
        reference: saved.reference,
        gatewayTransactionId: saved.gatewayTransactionId ?? input.gatewayTransactionId,
        status: saved.status,
      };
    } catch (error) {
      if (error instanceof PaymentTransactionConflictError) {
        throw new AppError(
          errorCodes.paymentTransactionConflict,
          clientMessages.paymentTransactionConflict,
          409,
          error.message,
        );
      }
      throw error;
    }
  }
}
