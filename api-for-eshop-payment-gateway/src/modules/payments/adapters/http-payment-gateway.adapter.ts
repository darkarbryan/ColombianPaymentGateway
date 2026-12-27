import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  PaymentGatewayRequestError,
  GatewayPaymentStatus,
  type GatewayTransaction,
  type PaymentGatewayPort,
} from '../ports/payment-gateway.port';

const gatewayStatuses: GatewayPaymentStatus[] = [
  GatewayPaymentStatus.pending,
  GatewayPaymentStatus.approved,
  GatewayPaymentStatus.declined,
  GatewayPaymentStatus.voided,
  GatewayPaymentStatus.error,
];

@Injectable()
export class HttpPaymentGatewayAdapter implements PaymentGatewayPort {
  constructor(private readonly configService: ConfigService) {}

  async findTransaction(transactionId: string): Promise<GatewayTransaction> {
    const baseUrl = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_BASE_URL',
    );
    const path = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_TRANSACTION_PATH',
    );
    const privateKey = this.configService.getOrThrow<string>(
      'PAYMENT_GATEWAY_PRIVATE_KEY',
    );

    let response: Response;
    try {
      response = await fetch(`${baseUrl}${path}/${transactionId}`, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${privateKey}`,
        },
      });
    } catch (error) {
      throw new PaymentGatewayRequestError(
        error instanceof Error ? error.message : 'Payment gateway request failed',
      );
    }

    if (response.status === 404) {
      throw new PaymentGatewayRequestError(
        'Payment gateway transaction was not found',
        true,
      );
    }
    if (!response.ok) {
      throw new PaymentGatewayRequestError(
        `Payment gateway transaction query failed with ${response.status}`,
      );
    }

    const body = (await response.json()) as { data?: Record<string, unknown> };
    return parseTransaction(body.data, transactionId);
  }
}

function parseTransaction(
  data: Record<string, unknown> | undefined,
  transactionId: string,
): GatewayTransaction {
  if (!data) {
    throw new PaymentGatewayRequestError(
      'Payment gateway transaction response is missing data',
    );
  }

  const status = data.status;
  const amountInCents = data.amount_in_cents;
  const currency = data.currency;
  const reference = data.reference;
  if (
    typeof status !== 'string' ||
    !gatewayStatuses.includes(status as GatewayPaymentStatus) ||
    typeof amountInCents !== 'number' ||
    typeof currency !== 'string' ||
    typeof reference !== 'string'
  ) {
    throw new PaymentGatewayRequestError(
      'Payment gateway transaction response is invalid',
    );
  }

  return {
    id: typeof data.id === 'string' ? data.id : transactionId,
    reference,
    status: status as GatewayPaymentStatus,
    statusMessage:
      typeof data.status_message === 'string' ? data.status_message : null,
    amountInCents,
    currency: currency.trim(),
    paymentMethodType:
      typeof data.payment_method_type === 'string'
        ? data.payment_method_type
        : null,
  };
}
