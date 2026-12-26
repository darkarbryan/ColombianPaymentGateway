import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import type { ProductView } from '../ports/product-reader.port';
import { GetProductService } from '../services/get-product.service';

@Controller('products')
export class GetProductController {
  constructor(private readonly getProductService: GetProductService) {}

  @Get(':productId')
  execute(
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ): Promise<ProductView> {
    return this.getProductService.execute(productId);
  }
}
