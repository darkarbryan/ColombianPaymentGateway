import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import type { QuoteCheckoutDto } from '../dto/quote-checkout.dto';
import {
  quoteReaderPort,
  type QuoteReaderPort,
} from '../ports/quote-reader.port';
import { ChargeCode } from '../charge-codes';
import { calculateQuote, type QuoteBreakdown } from './calculate-quote';

@Injectable()
export class QuoteCheckoutService {
  constructor(
    @Inject(quoteReaderPort)
    private readonly quotes: QuoteReaderPort,
  ) {}

  async execute(input: QuoteCheckoutDto): Promise<QuoteBreakdown> {
    this.assertItems(input);
    const city = await this.resolveCity(input);
    const lines = [];
    let currency = 'COP';

    for (const item of input.items) {
      const product = await this.quotes.findActiveProduct(item.productId);
      if (!product) {
        throw new AppError(
          errorCodes.notFound,
          clientMessages.notFound,
          404,
          `Product ${item.productId} was not found or is inactive`,
        );
      }
      currency = product.currency;
      lines.push({
        productId: product.id,
        quantity: item.quantity,
        unitPriceInCents: product.priceInCents,
      });
    }

    const charges = await this.quotes.listActiveCharges();
    const deliveryTaxId = await this.quotes.findActiveDeliveryTaxId();
    const deliveryCharge = charges.find(
      (charge) => charge.code === ChargeCode.deliveryFee,
    );
    if (!deliveryTaxId || !deliveryCharge) {
      throw this.unsupportedCharge(`${ChargeCode.deliveryFee} is missing`);
    }

    const cityFee = await this.quotes.findActiveDeliveryFee(
      city.id,
      deliveryTaxId,
    );

    try {
      return calculateQuote({
        currency,
        lines,
        charges,
        deliveryFeeInCents: cityFee ?? deliveryCharge.defaultValue,
      });
    } catch (error) {
      throw this.unsupportedCharge(
        error instanceof Error ? error.message : 'Unsupported charge',
      );
    }
  }

  private assertItems(input: QuoteCheckoutDto): void {
    const productIds = input.items.map((item) => item.productId);
    if (new Set(productIds).size !== productIds.length) {
      throw new AppError(
        errorCodes.validationError,
        clientMessages.validationError,
        400,
        'Quote items contain a repeated product',
      );
    }
    if (!input.cityId && !input.cityDaneCode) {
      throw new AppError(
        errorCodes.validationError,
        clientMessages.validationError,
        400,
        'Quote requires cityId or cityDaneCode',
      );
    }
  }

  private async resolveCity(input: QuoteCheckoutDto) {
    const city = await this.quotes.findActiveCity({
      cityId: input.cityId,
      cityDaneCode: input.cityDaneCode,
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

  private unsupportedCharge(technicalMessage: string): AppError {
    return new AppError(
      errorCodes.unsupportedCharge,
      clientMessages.unsupportedCharge,
      422,
      technicalMessage,
    );
  }
}
