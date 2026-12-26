import { jest } from '@jest/globals';
import { AppError } from '../../../shared/errors/app-error';
import { clientMessages, errorCodes } from '../../../shared/errors/error-codes';
import { GetProductService } from './get-product.service';

const product = {
  id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  name: 'Auriculares inalámbricos',
  description: 'Auriculares Bluetooth',
  priceInCents: 11900000,
  currency: 'COP',
  imageUrl: 'https://example.com/product.png',
  availableStock: 20,
};

describe('GetProductService', () => {
  it('returns the active product and its available stock', async () => {
    const service = new GetProductService({
      findActiveById: jest.fn().mockResolvedValue(product),
    });

    await expect(service.execute(product.id)).resolves.toEqual(product);
  });

  it('returns not found when the product is missing or inactive', async () => {
    const service = new GetProductService({
      findActiveById: jest.fn().mockResolvedValue(null),
    });

    await expect(service.execute(product.id)).rejects.toBeInstanceOf(AppError);
    await expect(service.execute(product.id)).rejects.toMatchObject({
      code: errorCodes.notFound,
      clientMessage: clientMessages.notFound,
      statusCode: 404,
    });
  });
});
