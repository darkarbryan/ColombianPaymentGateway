import { jest } from '@jest/globals';
import { TypeormProductReaderAdapter } from './typeorm-product-reader.adapter';

describe('TypeormProductReaderAdapter', () => {
  const product = {
    id: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
    name: 'Auriculares inalámbricos',
    description: 'Auriculares Bluetooth',
    priceInCents: 11900000,
    currency: 'COP',
    imageUrl: 'https://example.com/product.png',
  };

  it('returns the active product with available stock', async () => {
    const adapter = new TypeormProductReaderAdapter(
      { findOne: jest.fn().mockResolvedValue(product) } as never,
      { findOne: jest.fn().mockResolvedValue({ availableStock: 20 }) } as never,
    );

    await expect(adapter.findActiveById(product.id)).resolves.toEqual({
      ...product,
      availableStock: 20,
    });
  });

  it('returns null when the product is missing or inactive', async () => {
    const adapter = new TypeormProductReaderAdapter(
      { findOne: jest.fn().mockResolvedValue(null) } as never,
      { findOne: jest.fn() } as never,
    );

    await expect(adapter.findActiveById(product.id)).resolves.toBeNull();
  });

  it('returns null when the active product has no active stock row', async () => {
    const adapter = new TypeormProductReaderAdapter(
      { findOne: jest.fn().mockResolvedValue(product) } as never,
      { findOne: jest.fn().mockResolvedValue(null) } as never,
    );

    await expect(adapter.findActiveById(product.id)).resolves.toBeNull();
  });
});
