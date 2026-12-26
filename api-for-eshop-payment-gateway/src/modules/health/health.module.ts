import { Module } from '@nestjs/common';
import { HttpPaymentGatewayHealthAdapter } from './adapters/http-payment-gateway-health.adapter';
import { TypeormDatabaseHealthAdapter } from './adapters/typeorm-database-health.adapter';
import { GetHealthController } from './controllers/get-health.controller';
import { GetPaymentGatewayHealthController } from './controllers/get-payment-gateway-health.controller';
import { databaseHealthPort } from './ports/database-health.port';
import { paymentGatewayHealthPort } from './ports/payment-gateway-health.port';
import { GetHealthService } from './services/get-health.service';
import { GetPaymentGatewayHealthService } from './services/get-payment-gateway-health.service';

@Module({
  controllers: [GetHealthController, GetPaymentGatewayHealthController],
  providers: [
    GetHealthService,
    GetPaymentGatewayHealthService,
    { provide: databaseHealthPort, useClass: TypeormDatabaseHealthAdapter },
    {
      provide: paymentGatewayHealthPort,
      useClass: HttpPaymentGatewayHealthAdapter,
    },
  ],
})
export class HealthModule {}
