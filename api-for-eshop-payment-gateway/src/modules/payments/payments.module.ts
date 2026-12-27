import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DeliveryEntity } from '../checkout/adapters/persistence/delivery.entity';
import { OrderDetailEntity } from '../checkout/adapters/persistence/order-detail.entity';
import { OrderEntity } from '../checkout/adapters/persistence/order.entity';
import { ProductStockEntity } from '../products/adapters/persistence/product-stock.entity';
import { ExpirePaymentsScheduler } from './adapters/expire-payments.scheduler';
import { HttpPaymentGatewayAdapter } from './adapters/http-payment-gateway.adapter';
import { PaymentEntity } from './adapters/persistence/payment.entity';
import { TypeormPaymentStoreAdapter } from './adapters/persistence/typeorm-payment-store.adapter';
import { PaymentSystemClockAdapter } from './adapters/system-clock.adapter';
import { GetPaymentController } from './controllers/get-payment.controller';
import { RegisterPaymentTransactionController } from './controllers/register-payment-transaction.controller';
import { paymentClockPort } from './ports/clock.port';
import { paymentGatewayPort } from './ports/payment-gateway.port';
import { paymentStorePort } from './ports/payment-store.port';
import { ExpirePaymentsService } from './services/expire-payments.service';
import { GetPaymentService } from './services/get-payment.service';
import { RegisterPaymentTransactionService } from './services/register-payment-transaction.service';

@Module({
  imports: [
    ScheduleModule.forRoot(),
    TypeOrmModule.forFeature([
      PaymentEntity,
      OrderEntity,
      OrderDetailEntity,
      DeliveryEntity,
      ProductStockEntity,
    ]),
  ],
  controllers: [RegisterPaymentTransactionController, GetPaymentController],
  providers: [
    RegisterPaymentTransactionService,
    GetPaymentService,
    ExpirePaymentsService,
    ExpirePaymentsScheduler,
    { provide: paymentStorePort, useClass: TypeormPaymentStoreAdapter },
    { provide: paymentGatewayPort, useClass: HttpPaymentGatewayAdapter },
    { provide: paymentClockPort, useClass: PaymentSystemClockAdapter },
  ],
})
export class PaymentsModule {}
