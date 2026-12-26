import { randomUUID } from 'node:crypto';
import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import type { CreateCheckoutDto } from '../dto/create-checkout.dto';
import {
  checkoutCredentialsPort,
  type CheckoutCredentialsPort,
} from '../ports/checkout-credentials.port';
import {
  checkoutStorePort,
  DuplicateOrderRequestError,
  InsufficientStockError,
  type CheckoutStorePort,
  type StoredCheckout,
} from '../ports/checkout-store.port';
import { clockPort, type ClockPort } from '../ports/clock.port';
import {
  quoteReaderPort,
  type QuoteReaderPort,
} from '../ports/quote-reader.port';
import { QuoteCheckoutService } from './quote-checkout.service';
import { signIntegrity } from './sign-integrity';

export type CheckoutWidgetView = {
  reference: string;
  amountInCents: number;
  currency: string;
  integritySignature: string;
  publicKey: string;
  expiresAt: string;
  taxInCents: number;
};

export type CreateCheckoutResult = {
  created: boolean;
  checkout: CheckoutWidgetView;
};

@Injectable()
export class CreateCheckoutService {
  constructor(
    private readonly quoteCheckoutService: QuoteCheckoutService,
    @Inject(quoteReaderPort)
    private readonly quotes: QuoteReaderPort,
    @Inject(checkoutStorePort)
    private readonly store: CheckoutStorePort,
    @Inject(clockPort)
    private readonly clock: ClockPort,
    @Inject(checkoutCredentialsPort)
    private readonly credentials: CheckoutCredentialsPort,
  ) {}

  async execute(input: CreateCheckoutDto): Promise<CreateCheckoutResult> {
    const city = await this.resolveCity(input);
    const existing = await this.store.findByOrderRequestKey(
      input.orderRequestKey,
    );
    if (existing) {
      return this.replay(existing, input, city.id);
    }

    const quote = await this.quoteCheckoutService.execute({
      items: input.items,
      cityId: input.delivery.cityId,
      cityDaneCode: input.delivery.cityDaneCode,
    });
    const items = [];
    for (const line of quote.lines) {
      const product = await this.quotes.findActiveProduct(line.productId);
      if (!product) {
        throw new AppError(
          errorCodes.notFound,
          clientMessages.notFound,
          404,
          `Product ${line.productId} was not found or is inactive`,
        );
      }
      items.push({
        productId: line.productId,
        productName: product.name,
        quantity: line.quantity,
        unitPriceInCents: line.unitPriceInCents,
        subtotalInCents: line.subtotalInCents,
        taxRate: line.taxRate,
        taxInCents: line.taxInCents,
      });
    }

    const configuration = await this.store.findActiveGatewayConfiguration();
    if (!configuration) {
      throw new AppError(
        errorCodes.internalError,
        clientMessages.internalError,
        500,
        'Active payment gateway configuration is missing',
      );
    }

    const expiresAt = new Date(
      this.clock.now().getTime() +
        configuration.transactionTimeAliveSeconds * 1000,
    );

    try {
      const stored = await this.store.create({
        orderRequestKey: input.orderRequestKey,
        customer: input.customer,
        items,
        delivery: {
          cityId: city.id,
          cityName: city.name,
          departmentName: city.departmentName,
          recipientName: input.delivery.recipientName,
          addressLine1: input.delivery.addressLine1,
          addressLine2: emptyToNull(input.delivery.addressLine2),
          phoneNumber: input.delivery.phoneNumber,
          deliveryFeeInCents: quote.deliveryFeeInCents,
        },
        currency: quote.currency,
        subtotalInCents: quote.subtotalInCents,
        baseFeeInCents: quote.baseFeeInCents,
        taxRate: quote.taxRate,
        taxInCents: quote.taxInCents,
        totalInCents: quote.totalInCents,
        reference: randomUUID(),
        paymentGatewayConfigurationId: configuration.id,
        expiresAt,
      });
      return { created: true, checkout: this.toWidget(stored) };
    } catch (error) {
      if (error instanceof InsufficientStockError) {
        throw new AppError(
          errorCodes.insufficientStock,
          clientMessages.insufficientStock,
          409,
          error.message,
        );
      }
      if (error instanceof DuplicateOrderRequestError) {
        const raced = await this.store.findByOrderRequestKey(
          input.orderRequestKey,
        );
        if (!raced) {
          throw new AppError(
            errorCodes.internalError,
            clientMessages.internalError,
            500,
            'Duplicate order request key could not be loaded',
          );
        }
        return this.replay(raced, input, city.id);
      }
      throw error;
    }
  }

  private replay(
    existing: StoredCheckout,
    input: CreateCheckoutDto,
    cityId: string,
  ): CreateCheckoutResult {
    if (!this.matches(existing, input, cityId)) {
      throw new AppError(
        errorCodes.orderRequestConflict,
        clientMessages.orderRequestConflict,
        409,
        'Order request key was reused with different checkout data',
      );
    }
    return { created: false, checkout: this.toWidget(existing) };
  }

  private matches(
    existing: StoredCheckout,
    input: CreateCheckoutDto,
    cityId: string,
  ): boolean {
    const requestedItems = [...input.items]
      .map((item) => `${item.productId}:${item.quantity}`)
      .sort();
    const storedItems = [...existing.items]
      .map((item) => `${item.productId}:${item.quantity}`)
      .sort();

    return (
      existing.customer.email === input.customer.email &&
      existing.customer.fullName === input.customer.fullName &&
      existing.customer.phoneNumber === input.customer.phoneNumber &&
      existing.customer.legalIdType === input.customer.legalIdType &&
      existing.customer.legalId === input.customer.legalId &&
      existing.delivery.cityId === cityId &&
      existing.delivery.recipientName === input.delivery.recipientName &&
      existing.delivery.addressLine1 === input.delivery.addressLine1 &&
      existing.delivery.addressLine2 ===
        emptyToNull(input.delivery.addressLine2) &&
      existing.delivery.phoneNumber === input.delivery.phoneNumber &&
      requestedItems.join('|') === storedItems.join('|')
    );
  }

  private async resolveCity(input: CreateCheckoutDto) {
    if (!input.delivery.cityId && !input.delivery.cityDaneCode) {
      throw new AppError(
        errorCodes.validationError,
        clientMessages.validationError,
        400,
        'Checkout requires cityId or cityDaneCode',
      );
    }
    const city = await this.quotes.findActiveCity({
      cityId: input.delivery.cityId,
      cityDaneCode: input.delivery.cityDaneCode,
    });
    if (!city) {
      throw new AppError(
        errorCodes.invalidCity,
        clientMessages.invalidCity,
        422,
        'City was not found or is inactive',
      );
    }
    return city;
  }

  private toWidget(stored: StoredCheckout): CheckoutWidgetView {
    const expiresAt = stored.payment.expiresAt.toISOString();
    return {
      reference: stored.payment.reference,
      amountInCents: stored.payment.amountInCents,
      currency: stored.payment.currency,
      integritySignature: signIntegrity({
        reference: stored.payment.reference,
        amountInCents: stored.payment.amountInCents,
        currency: stored.payment.currency,
        expiresAt,
        integritySecret: this.credentials.integritySecret(),
      }),
      publicKey: this.credentials.publicKey(),
      expiresAt,
      taxInCents: stored.payment.taxInCents,
    };
  }
}

function emptyToNull(value?: string): string | null {
  return value && value.length > 0 ? value : null;
}
