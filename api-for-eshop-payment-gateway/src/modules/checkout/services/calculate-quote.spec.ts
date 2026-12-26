import { calculateQuote, roundToPesosInCents } from './calculate-quote';

const charges = [
  { code: 'VAT', valueType: 'PERCENTAGE' as const, defaultValue: 1900 },
  { code: 'BASE_FEE', valueType: 'PERCENTAGE' as const, defaultValue: 150 },
  { code: 'DELIVERY_FEE', valueType: 'FIXED' as const, defaultValue: 1000000 },
];

describe('calculateQuote', () => {
  it('matches the seed product example with the default delivery fee', () => {
    const quote = calculateQuote({
      currency: 'COP',
      lines: [
        {
          productId: 'product-1',
          quantity: 1,
          unitPriceInCents: 11900000,
        },
      ],
      charges,
      deliveryFeeInCents: 1000000,
    });

    expect(quote).toMatchObject({
      subtotalInCents: 11900000,
      taxInCents: 1900000,
      baseFeeInCents: 178500,
      deliveryFeeInCents: 1000000,
      totalInCents: 13078500,
    });
  });

  it('uses the city delivery fee when one is provided', () => {
    const quote = calculateQuote({
      currency: 'COP',
      lines: [
        {
          productId: 'product-1',
          quantity: 1,
          unitPriceInCents: 11900000,
        },
      ],
      charges,
      deliveryFeeInCents: 800000,
    });

    expect(quote.deliveryFeeInCents).toBe(800000);
    expect(quote.totalInCents).toBe(12878500);
  });

  it('rejects an unsupported charge type', () => {
    expect(() =>
      calculateQuote({
        currency: 'COP',
        lines: [
          {
            productId: 'product-1',
            quantity: 1,
            unitPriceInCents: 11900000,
          },
        ],
        charges: [
          ...charges.filter((charge) => charge.code !== 'BASE_FEE'),
          { code: 'BASE_FEE', valueType: 'PER_QUANTITY', defaultValue: 150 },
        ],
        deliveryFeeInCents: 1000000,
      }),
    ).toThrow('Unsupported charge BASE_FEE');
  });

  it('rounds calculated amounts to whole pesos', () => {
    expect(roundToPesosInCents(178550)).toBe(178600);
  });
});
