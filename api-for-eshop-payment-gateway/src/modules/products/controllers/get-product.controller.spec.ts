import { jest } from '@jest/globals';
import { GetProductController } from './get-product.controller';

describe('GetProductController', () => {
  it('delegates the product id to the service', async () => {
    const product = {
      id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
      availableStock: 20,
    };
    const service = { execute: jest.fn().mockResolvedValue(product) };
    const controller = new GetProductController(service as never);

    await expect(controller.execute(product.id)).resolves.toEqual(product);
    expect(service.execute).toHaveBeenCalledWith(product.id);
  });
});
