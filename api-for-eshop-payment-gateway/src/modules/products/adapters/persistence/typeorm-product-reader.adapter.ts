import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type {
  ProductReaderPort,
  ProductView,
} from '../../ports/product-reader.port';
import { ProductStockEntity } from './product-stock.entity';
import { ProductEntity } from './product.entity';

@Injectable()
export class TypeormProductReaderAdapter implements ProductReaderPort {
  constructor(
    @InjectRepository(ProductEntity)
    private readonly products: Repository<ProductEntity>,
    @InjectRepository(ProductStockEntity)
    private readonly stocks: Repository<ProductStockEntity>,
  ) {}

  async findActiveById(productId: string): Promise<ProductView | null> {
    const product = await this.products.findOne({
      where: { id: productId, isActive: true },
    });
    if (!product) {
      return null;
    }

    const stock = await this.stocks.findOne({
      where: { productId, isActive: true },
    });
    if (!stock) {
      return null;
    }

    return {
      id: product.id,
      name: product.name,
      description: product.description,
      priceInCents: product.priceInCents,
      currency: product.currency,
      imageUrl: product.imageUrl,
      availableStock: stock.availableStock,
    };
  }
}
