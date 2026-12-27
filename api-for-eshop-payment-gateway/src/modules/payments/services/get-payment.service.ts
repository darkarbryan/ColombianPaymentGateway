import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import {
  paymentClockPort,
  type PaymentClockPort,
} from '../ports/clock.port';
import {
  paymentGatewayPort,
  PaymentGatewayRequestError,
  type GatewayPaymentStatus,
  type PaymentGatewayPort,
} from '../ports/payment-gateway.port';
import {
  paymentStorePort,
  type PaymentStorePort,
  type StoredPayment,
} from '../ports/payment-store.port';
import { ExpirePaymentsService } from './expire-payments.service';
import { isDueForExpiration } from './payment-expiration';

export type PaymentView = {
  reference: string;
  status: string;
  statusMessage: string | null;
  amountInCents: number;
  currency: string;
};

const finalStatuses: GatewayPaymentStatus[] = [
  'APPROVED',
  'DECLINED',
  'VOIDED',
  'ERROR',
];

@Injectable()
export class GetPaymentService {
  constructor(
    @Inject(paymentStorePort)
    private readonly payments: PaymentStorePort,
    @Inject(paymentGatewayPort)
    private readonly gateway: PaymentGatewayPort,
    @Inject(paymentClockPort)
    private readonly clock: PaymentClockPort,
    private readonly expirePaymentsService: ExpirePaymentsService,
  ) {}

  async execute(reference: string): Promise<PaymentView> {
    const payment = await this.payments.findByReference(reference);
    if (!payment) {
      throw new AppError(
        errorCodes.notFound,
        clientMessages.notFound,
        404,
        `Payment ${reference} was not found`,
      );
    }

    if (payment.status !== 'PENDING') {
      return toView(payment);
    }

    if (isDueForExpiration(payment.expiresAt, this.clock.now())) {
      const expired = await this.expirePaymentsService.execute(reference);
      return toView(expired ?? payment);
    }

    if (!payment.gatewayTransactionId) {
      return toView(payment);
    }

    let transaction;
    try {
      transaction = await this.gateway.findTransaction(
        payment.gatewayTransactionId,
      );
    } catch (error) {
      if (error instanceof PaymentGatewayRequestError && error.notFound) {
        throw new AppError(
          errorCodes.notFound,
          clientMessages.notFound,
          404,
          error.message,
        );
      }
      throw new AppError(
        errorCodes.paymentProviderUnavailable,
        clientMessages.paymentProviderUnavailable,
        503,
        error instanceof Error ? error.message : 'Payment gateway query failed',
      );
    }

    if (
      transaction.reference !== payment.reference ||
      transaction.amountInCents !== payment.amountInCents ||
      transaction.currency !== payment.currency
    ) {
      throw new AppError(
        errorCodes.paymentProviderUnavailable,
        clientMessages.paymentProviderUnavailable,
        503,
        'Payment gateway transaction does not match the local payment',
      );
    }

    if (!finalStatuses.includes(transaction.status)) {
      return toView(payment);
    }

    const finalStatus = transaction.status as Exclude<
      GatewayPaymentStatus,
      'PENDING'
    >;
    await this.payments.finalize({
      paymentId: payment.id,
      orderId: payment.orderId,
      status: finalStatus,
      statusMessage: transaction.statusMessage,
      paymentMethodType: transaction.paymentMethodType,
      finalizedAt: this.clock.now(),
    });

    const updated = await this.payments.findByReference(reference);
    return toView(updated ?? payment);
  }
}

function toView(payment: StoredPayment): PaymentView {
  return {
    reference: payment.reference,
    status: payment.status,
    statusMessage: payment.statusMessage,
    amountInCents: payment.amountInCents,
    currency: payment.currency,
  };
}
