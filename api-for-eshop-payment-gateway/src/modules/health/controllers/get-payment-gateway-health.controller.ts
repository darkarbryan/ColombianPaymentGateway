import { Controller, Get } from '@nestjs/common';
import { GetPaymentGatewayHealthService } from '../services/get-payment-gateway-health.service';

@Controller('health/payment-gateway')
export class GetPaymentGatewayHealthController {
  constructor(
    private readonly getPaymentGatewayHealthService: GetPaymentGatewayHealthService,
  ) {}

  @Get()
  execute(): Promise<{ status: 'ok' }> {
    return this.getPaymentGatewayHealthService.execute();
  }
}
