import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CityEntity } from '../geography/adapters/persistence/city.entity';
import { DepartmentEntity } from '../geography/adapters/persistence/department.entity';
import { PaymentGatewayConfigurationEntity } from '../payments/adapters/persistence/payment-gateway-configuration.entity';
import { PaymentEntity } from '../payments/adapters/persistence/payment.entity';
import { ProductEntity } from '../products/adapters/persistence/product.entity';
import { ProductStockEntity } from '../products/adapters/persistence/product-stock.entity';
import { EnvCheckoutCredentialsAdapter } from './adapters/env-checkout-credentials.adapter';
import { CustomerEntity } from './adapters/persistence/customer.entity';
import { DeliveryConfigEntity } from './adapters/persistence/delivery-config.entity';
import { DeliveryEntity } from './adapters/persistence/delivery.entity';
import { OrderDetailEntity } from './adapters/persistence/order-detail.entity';
import { OrderEntity } from './adapters/persistence/order.entity';
import { TaxEntity } from './adapters/persistence/tax.entity';
import { TypeormCheckoutStoreAdapter } from './adapters/persistence/typeorm-checkout-store.adapter';
import { TypeormQuoteReaderAdapter } from './adapters/persistence/typeorm-quote-reader.adapter';
import { SystemClockAdapter } from './adapters/system-clock.adapter';
import { CreateCheckoutController } from './controllers/create-checkout.controller';
import { QuoteCheckoutController } from './controllers/quote-checkout.controller';
import { checkoutCredentialsPort } from './ports/checkout-credentials.port';
import { checkoutStorePort } from './ports/checkout-store.port';
import { clockPort } from './ports/clock.port';
import { quoteReaderPort } from './ports/quote-reader.port';
import { CreateCheckoutService } from './services/create-checkout.service';
import { QuoteCheckoutService } from './services/quote-checkout.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductEntity,
      ProductStockEntity,
      CityEntity,
      DepartmentEntity,
      TaxEntity,
      DeliveryConfigEntity,
      CustomerEntity,
      OrderEntity,
      OrderDetailEntity,
      DeliveryEntity,
      PaymentEntity,
      PaymentGatewayConfigurationEntity,
    ]),
  ],
  controllers: [QuoteCheckoutController, CreateCheckoutController],
  providers: [
    QuoteCheckoutService,
    CreateCheckoutService,
    { provide: quoteReaderPort, useClass: TypeormQuoteReaderAdapter },
    { provide: checkoutStorePort, useClass: TypeormCheckoutStoreAdapter },
    { provide: clockPort, useClass: SystemClockAdapter },
    {
      provide: checkoutCredentialsPort,
      useClass: EnvCheckoutCredentialsAdapter,
    },
  ],
})
export class CheckoutModule {}
