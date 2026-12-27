import { Body, Controller, Post, Res } from '@nestjs/common';
import {
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import { CreateCheckoutDto } from '../dto/create-checkout.dto';
import {
  CreateCheckoutService,
  type CheckoutWidgetView,
} from '../services/create-checkout.service';

@ApiTags('checkout')
@Controller('checkouts')
export class CreateCheckoutController {
  constructor(private readonly createCheckoutService: CreateCheckoutService) {}

  @Post()
  @ApiOperation({
    summary: 'Create a pending checkout and reserve stock',
    description:
      'Recalculates amounts, creates the order and returns the widget payload. The same orderRequestKey returns the existing checkout.',
  })
  @ApiResponse({
    status: 201,
    description: 'Checkout created',
    schema: {
      example: {
        reference: '402388bf-e1f3-43ff-8234-8260d5d0b674',
        amountInCents: 12878500,
        currency: 'COP',
        integritySignature: 'signature',
        publicKey: 'public-key',
        expiresAt: '2026-12-27T18:00:00.000Z',
        taxInCents: 1900000,
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'Existing checkout returned for the same orderRequestKey',
  })
  @ApiResponse({ status: 400, type: ApiErrorResponse })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  @ApiResponse({ status: 409, type: ApiErrorResponse })
  @ApiResponse({ status: 429, type: ApiErrorResponse })
  @ApiResponse({ status: 422, type: ApiErrorResponse })
  async execute(
    @Body() body: CreateCheckoutDto,
    @Res({ passthrough: true }) response: Response,
  ): Promise<CheckoutWidgetView> {
    const result = await this.createCheckoutService.execute(body);
    response.status(result.created ? 201 : 200);
    return result.checkout;
  }
}
