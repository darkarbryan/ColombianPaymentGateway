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
  GatewayPaymentStatus,
  type PaymentGatewayPort,
} from '../ports/payment-gateway.port';
import {
  paymentStorePort,
  type PaymentStorePort,
  type StoredPayment,
} from '../ports/payment-store.port';
import { PaymentStatus } from '../adapters/persistence/payment.entity';
import {
  expirationCutoff,
  isDueForExpiration,
} from './payment-expiration';

const finalStatuses: GatewayPaymentStatus[] = [
  GatewayPaymentStatus.approved,
  GatewayPaymentStatus.declined,
  GatewayPaymentStatus.voided,
  GatewayPaymentStatus.error,
];

@Injectable()
export class ExpirePaymentsService {
  constructor(
    @Inject(paymentStorePort)
    private readonly payments: PaymentStorePort,
    @Inject(paymentGatewayPort)
    private readonly gateway: PaymentGatewayPort,
    @Inject(paymentClockPort)
    private readonly clock: PaymentClockPort,
  ) {}

  async execute(reference: string): Promise<StoredPayment | null> {
    const payment = await this.payments.findByReference(reference);
    if (!payment) {
      return null;
    }
    await this.expireIfDue(payment);
    return this.payments.findByReference(reference);
  }

  async executeDue(): Promise<void> {
    const due = await this.payments.findDuePending(
      expirationCutoff(this.clock.now()),
    );
    for (const payment of due) {
      try {
        await this.expireIfDue(payment);
      } catch {
        // A failed gateway query must leave that payment pending for the next run.
      }
    }
  }

  private async expireIfDue(payment: StoredPayment): Promise<void> {
    const now = this.clock.now();
    if (
      payment.status !== PaymentStatus.pending ||
      !isDueForExpiration(payment.expiresAt, now)
    ) {
      return;
    }

    if (payment.gatewayTransactionId) {
      const transaction = await this.readGatewayTransaction(payment);
      if (finalStatuses.includes(transaction.status)) {
        await this.payments.finalize({
          paymentId: payment.id,
          orderId: payment.orderId,
          status: transaction.status as unknown as Exclude<
            PaymentStatus,
            PaymentStatus.pending
          >,
          statusMessage: transaction.statusMessage,
          paymentMethodType: transaction.paymentMethodType,
          finalizedAt: now,
        });
        return;
      }
    }

    await this.payments.finalize({
      paymentId: payment.id,
      orderId: payment.orderId,
      status: PaymentStatus.expired,
      statusMessage: 'El pago expiró.',
      paymentMethodType: null,
      finalizedAt: now,
    });
  }

  private async readGatewayTransaction(payment: StoredPayment) {
    try {
      const transaction = await this.gateway.findTransaction(
        payment.gatewayTransactionId as string,
      );
      if (
        transaction.reference !== payment.reference ||
        transaction.amountInCents !== payment.amountInCents ||
        transaction.currency !== payment.currency
      ) {
        throw new PaymentGatewayRequestError(
          'Payment gateway transaction does not match the local payment',
        );
      }
      return transaction;
    } catch (error) {
      throw new AppError(
        errorCodes.paymentProviderUnavailable,
        clientMessages.paymentProviderUnavailable,
        503,
        error instanceof Error ? error.message : 'Payment gateway query failed',
      );
    }
  }
}
