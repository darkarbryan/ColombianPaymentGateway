import { Controller, Get, Param, ParseUUIDPipe } from '@nestjs/common';
import {
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../../shared/http/api-error.response';
import type { ProductView } from '../ports/product-reader.port';
import { GetProductService } from '../services/get-product.service';

@ApiTags('products')
@Controller('products')
export class GetProductController {
  constructor(private readonly getProductService: GetProductService) {}

  @Get(':productId')
  @ApiOperation({ summary: 'Get an active product and its available stock' })
  @ApiParam({
    name: 'productId',
    example: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  })
  @ApiOkResponse({
    schema: {
      example: {
        id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
        name: 'Auriculares inalámbricos',
        description: 'Auriculares Bluetooth con estuche de carga.',
        priceInCents: 11900000,
        currency: 'COP',
        imageUrl: 'https://images.example/headphones.jpg',
        availableStock: 20,
      },
    },
  })
  @ApiResponse({ status: 404, type: ApiErrorResponse })
  execute(
    @Param('productId', new ParseUUIDPipe()) productId: string,
  ): Promise<ProductView> {
    return this.getProductService.execute(productId);
  }
}
