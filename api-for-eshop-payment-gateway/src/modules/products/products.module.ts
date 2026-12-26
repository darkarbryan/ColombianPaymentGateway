import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TypeormProductReaderAdapter } from './adapters/persistence/typeorm-product-reader.adapter';
import { ProductStockEntity } from './adapters/persistence/product-stock.entity';
import { ProductEntity } from './adapters/persistence/product.entity';
import { GetProductController } from './controllers/get-product.controller';
import { productReaderPort } from './ports/product-reader.port';
import { GetProductService } from './services/get-product.service';

@Module({
  imports: [TypeOrmModule.forFeature([ProductEntity, ProductStockEntity])],
  controllers: [GetProductController],
  providers: [
    GetProductService,
    { provide: productReaderPort, useClass: TypeormProductReaderAdapter },
  ],
})
export class ProductsModule {}
