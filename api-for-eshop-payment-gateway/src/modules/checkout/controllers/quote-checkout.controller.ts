import { Body, Controller, Post } from '@nestjs/common';
import { QuoteCheckoutDto } from '../dto/quote-checkout.dto';
import type { QuoteBreakdown } from '../services/calculate-quote';
import { QuoteCheckoutService } from '../services/quote-checkout.service';

@Controller('checkouts')
export class QuoteCheckoutController {
  constructor(private readonly quoteCheckoutService: QuoteCheckoutService) {}

  @Post('quote')
  execute(@Body() body: QuoteCheckoutDto): Promise<QuoteBreakdown> {
    return this.quoteCheckoutService.execute(body);
  }
}
