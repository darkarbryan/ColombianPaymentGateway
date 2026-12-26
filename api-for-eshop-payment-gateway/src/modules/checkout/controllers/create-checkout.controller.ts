import { Body, Controller, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { CreateCheckoutDto } from '../dto/create-checkout.dto';
import {
  CreateCheckoutService,
  type CheckoutWidgetView,
} from '../services/create-checkout.service';

@Controller('checkouts')
export class CreateCheckoutController {
  constructor(private readonly createCheckoutService: CreateCheckoutService) {}

  @Post()
  async execute(
    @Body() body: CreateCheckoutDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CheckoutWidgetView> {
    const result = await this.createCheckoutService.execute(body);
    response.status(result.created ? 201 : 200);
    return result.checkout;
  }
}
