import { Controller, Get } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import { GetPaymentGatewayHealthService } from '../services/get-payment-gateway-health.service';

@ApiTags('health')
@Controller('health/payment-gateway')
export class GetPaymentGatewayHealthController {
  constructor(
    private readonly getPaymentGatewayHealthService: GetPaymentGatewayHealthService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Check payment provider health',
    description:
      'Asks the Pasarela de pagos colombiana whether the merchant configuration is reachable.',
  })
  @ApiOkResponse({
    schema: { example: { status: 'ok' } },
  })
  @ApiResponse({ status: 503, type: ApiErrorResponse })
  execute(): Promise<{ status: 'ok' }> {
    return this.getPaymentGatewayHealthService.execute();
  }
}
