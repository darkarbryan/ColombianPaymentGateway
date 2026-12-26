import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import {
  productReaderPort,
  type ProductReaderPort,
  type ProductView,
} from '../ports/product-reader.port';

@Injectable()
export class GetProductService {
  constructor(
    @Inject(productReaderPort)
    private readonly products: ProductReaderPort,
  ) {}

  async execute(productId: string): Promise<ProductView> {
    const product = await this.products.findActiveById(productId);
    if (!product) {
      throw new AppError(
        errorCodes.notFound,
        clientMessages.notFound,
        404,
        `Product ${productId} was not found or is inactive`,
      );
    }
    return product;
  }
}
