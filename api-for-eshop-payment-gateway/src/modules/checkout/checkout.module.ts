import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CityEntity } from '../geography/adapters/persistence/city.entity';
import { ProductEntity } from '../products/adapters/persistence/product.entity';
import { TypeormQuoteReaderAdapter } from './adapters/persistence/typeorm-quote-reader.adapter';
import { DeliveryConfigEntity } from './adapters/persistence/delivery-config.entity';
import { TaxEntity } from './adapters/persistence/tax.entity';
import { QuoteCheckoutController } from './controllers/quote-checkout.controller';
import { quoteReaderPort } from './ports/quote-reader.port';
import { QuoteCheckoutService } from './services/quote-checkout.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductEntity,
      CityEntity,
      TaxEntity,
      DeliveryConfigEntity,
    ]),
  ],
  controllers: [QuoteCheckoutController],
  providers: [
    QuoteCheckoutService,
    { provide: quoteReaderPort, useClass: TypeormQuoteReaderAdapter },
  ],
})
export class CheckoutModule {}
