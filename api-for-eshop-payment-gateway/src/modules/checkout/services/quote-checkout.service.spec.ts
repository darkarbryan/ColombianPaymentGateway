import { jest } from '@jest/globals';
import { errorCodes } from '../../../shared/errors/error-codes';
import { QuoteCheckoutService } from './quote-checkout.service';

const charges = [
  { code: 'VAT', valueType: 'PERCENTAGE' as const, defaultValue: 1900 },
  { code: 'BASE_FEE', valueType: 'PERCENTAGE' as const, defaultValue: 150 },
  { code: 'DELIVERY_FEE', valueType: 'FIXED' as const, defaultValue: 1000000 },
];

function reader(overrides: Record<string, unknown> = {}) {
  return {
    findActiveProduct: jest.fn().mockResolvedValue({
      id: 'product-1',
      priceInCents: 11900000,
      currency: 'COP',
    }),
    findActiveCity: jest.fn().mockResolvedValue({ id: 'city-1' }),
    listActiveCharges: jest.fn().mockResolvedValue(charges),
    findActiveDeliveryTaxId: jest.fn().mockResolvedValue('tax-delivery'),
    findActiveDeliveryFee: jest.fn().mockResolvedValue(null),
    ...overrides,
  };
}

describe('QuoteCheckoutService', () => {
  const input = {
    items: [{ productId: 'product-1', quantity: 1 }],
    cityDaneCode: '05001',
  };

  it('uses the default delivery fee when the city has no own fee', async () => {
    const service = new QuoteCheckoutService(reader() as never);

    await expect(service.execute(input)).resolves.toMatchObject({
      deliveryFeeInCents: 1000000,
      totalInCents: 13078500,
    });
  });

  it('uses the city delivery fee when it exists', async () => {
    const service = new QuoteCheckoutService(
      reader({
        findActiveDeliveryFee: jest.fn().mockResolvedValue(800000),
      }) as never,
    );

    await expect(
      service.execute({ ...input, cityId: undefined, cityDaneCode: '11001' }),
    ).resolves.toMatchObject({
      deliveryFeeInCents: 800000,
      totalInCents: 12878500,
    });
  });

  it('rejects an invalid city', async () => {
    const service = new QuoteCheckoutService(
      reader({ findActiveCity: jest.fn().mockResolvedValue(null) }) as never,
    );

    await expect(service.execute(input)).rejects.toMatchObject({
      code: errorCodes.invalidCity,
      statusCode: 422,
    });
  });

  it('rejects a missing product', async () => {
    const service = new QuoteCheckoutService(
      reader({ findActiveProduct: jest.fn().mockResolvedValue(null) }) as never,
    );

    await expect(service.execute(input)).rejects.toMatchObject({
      code: errorCodes.notFound,
      statusCode: 404,
    });
  });

  it('rejects repeated products and a missing city', async () => {
    const service = new QuoteCheckoutService(reader() as never);

    await expect(
      service.execute({
        items: [
          { productId: 'product-1', quantity: 1 },
          { productId: 'product-1', quantity: 2 },
        ],
        cityDaneCode: '05001',
      }),
    ).rejects.toMatchObject({ statusCode: 400 });

    await expect(
      service.execute({ items: [{ productId: 'product-1', quantity: 1 }] }),
    ).rejects.toMatchObject({ statusCode: 400 });
  });

  it('rejects an unsupported active charge', async () => {
    const service = new QuoteCheckoutService(
      reader({
        listActiveCharges: jest.fn().mockResolvedValue([
          ...charges.filter((charge) => charge.code !== 'VAT'),
          { code: 'VAT', valueType: 'PER_QUANTITY', defaultValue: 1900 },
        ]),
      }) as never,
    );

    await expect(service.execute(input)).rejects.toMatchObject({
      code: errorCodes.unsupportedCharge,
      statusCode: 422,
    });
  });

  it('rejects a quote when the delivery charge is missing', async () => {
    const service = new QuoteCheckoutService(
      reader({
        findActiveDeliveryTaxId: jest.fn().mockResolvedValue(null),
      }) as never,
    );

    await expect(service.execute(input)).rejects.toMatchObject({
      code: errorCodes.unsupportedCharge,
    });
  });
});
