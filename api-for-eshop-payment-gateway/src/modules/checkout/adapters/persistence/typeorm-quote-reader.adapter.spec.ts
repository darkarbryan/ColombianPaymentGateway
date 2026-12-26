import { jest } from '@jest/globals';
import { TypeormQuoteReaderAdapter } from './typeorm-quote-reader.adapter';

describe('TypeormQuoteReaderAdapter', () => {
  it('returns an active product', async () => {
    const adapter = createAdapter({
      products: {
        findOne: jest.fn().mockResolvedValue({
          id: 'product-1',
          name: 'Headphones',
          priceInCents: 11900000,
          currency: 'COP',
        }),
      },
    });

    await expect(adapter.findActiveProduct('product-1')).resolves.toEqual({
      id: 'product-1',
      name: 'Headphones',
      priceInCents: 11900000,
      currency: 'COP',
    });
  });

  it('returns null when the product is missing', async () => {
    const adapter = createAdapter({
      products: { findOne: jest.fn().mockResolvedValue(null) },
    });

    await expect(adapter.findActiveProduct('product-1')).resolves.toBeNull();
  });

  it('finds an active city by id or DANE code', async () => {
    const findOne = jest.fn().mockResolvedValue({
      id: 'city-1',
      name: 'Medellin',
      departmentId: 'department-1',
    });
    const adapter = createAdapter({
      cities: { findOne },
      departments: {
        findOne: jest.fn().mockResolvedValue({ name: 'Antioquia' }),
      },
    });

    await expect(adapter.findActiveCity({ cityId: 'city-1' })).resolves.toEqual({
      id: 'city-1',
      name: 'Medellin',
      departmentName: 'Antioquia',
    });
    await expect(
      adapter.findActiveCity({ cityDaneCode: '05001' }),
    ).resolves.toEqual({
      id: 'city-1',
      name: 'Medellin',
      departmentName: 'Antioquia',
    });
  });

  it('returns null when the city or its department is missing', async () => {
    const adapter = createAdapter({
      cities: { findOne: jest.fn().mockResolvedValue(null) },
    });

    await expect(
      adapter.findActiveCity({ cityDaneCode: '05001' }),
    ).resolves.toBeNull();

    const inactiveDepartment = createAdapter({
      cities: {
        findOne: jest.fn().mockResolvedValue({
          id: 'city-1',
          name: 'Medellin',
          departmentId: 'department-1',
        }),
      },
      departments: { findOne: jest.fn().mockResolvedValue(null) },
    });
    await expect(
      inactiveDepartment.findActiveCity({ cityDaneCode: '05001' }),
    ).resolves.toBeNull();
  });

  it('lists active charges and the city delivery fee', async () => {
    const adapter = createAdapter({
      taxes: {
        find: jest.fn().mockResolvedValue([
          { code: 'VAT', valueType: 'PERCENTAGE', defaultValue: 1900 },
        ]),
        findOne: jest.fn().mockResolvedValue({ id: 'tax-delivery' }),
      },
      deliveryConfigs: {
        findOne: jest.fn().mockResolvedValue({ valueInCents: 800000 }),
      },
    });

    await expect(adapter.listActiveCharges()).resolves.toEqual([
      { code: 'VAT', valueType: 'PERCENTAGE', defaultValue: 1900 },
    ]);
    await expect(adapter.findActiveDeliveryTaxId()).resolves.toBe('tax-delivery');
    await expect(
      adapter.findActiveDeliveryFee('city-1', 'tax-delivery'),
    ).resolves.toBe(800000);
  });

  it('returns null when the delivery tax or city fee is missing', async () => {
    const adapter = createAdapter({
      taxes: { findOne: jest.fn().mockResolvedValue(null) },
      deliveryConfigs: { findOne: jest.fn().mockResolvedValue(null) },
    });

    await expect(adapter.findActiveDeliveryTaxId()).resolves.toBeNull();
    await expect(
      adapter.findActiveDeliveryFee('city-1', 'tax-delivery'),
    ).resolves.toBeNull();
  });
});

function createAdapter(overrides: {
  products?: { findOne: unknown };
  cities?: { findOne: unknown };
  departments?: { findOne: unknown };
  taxes?: { find?: unknown; findOne?: unknown };
  deliveryConfigs?: { findOne: unknown };
}) {
  return new TypeormQuoteReaderAdapter(
    (overrides.products ?? { findOne: jest.fn() }) as never,
    (overrides.cities ?? { findOne: jest.fn() }) as never,
    (overrides.departments ?? { findOne: jest.fn() }) as never,
    (overrides.taxes ?? { find: jest.fn(), findOne: jest.fn() }) as never,
    (overrides.deliveryConfigs ?? { findOne: jest.fn() }) as never,
  );
}
