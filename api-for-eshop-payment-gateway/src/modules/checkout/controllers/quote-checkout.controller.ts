import { Body, Controller, Post } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import { QuoteCheckoutDto } from '../dto/quote-checkout.dto';
import type { QuoteBreakdown } from '../services/calculate-quote';
import { QuoteCheckoutService } from '../services/quote-checkout.service';

@ApiTags('checkout')
@Controller('checkouts')
export class QuoteCheckoutController {
  constructor(private readonly quoteCheckoutService: QuoteCheckoutService) {}

  @Post('quote')
  @ApiOperation({
    summary: 'Quote a checkout without reserving stock',
    description:
      'Calculates subtotal, VAT, base fee, delivery fee and total. Does not persist an order.',
  })
  @ApiOkResponse({
    schema: {
      example: {
        currency: 'COP',
        subtotalInCents: 11900000,
        taxRate: 1900,
        taxInCents: 1900000,
        baseFeeInCents: 178500,
        deliveryFeeInCents: 800000,
        totalInCents: 12878500,
      },
    },
  })
  @ApiResponse({ status: 400, type: ApiErrorResponse })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  @ApiResponse({ status: 422, type: ApiErrorResponse })
  execute(@Body() body: QuoteCheckoutDto): Promise<QuoteBreakdown> {
    return this.quoteCheckoutService.execute(body);
  }
}
