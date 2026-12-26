import { jest } from '@jest/globals';
import { QuoteCheckoutController } from './quote-checkout.controller';

describe('QuoteCheckoutController', () => {
  it('delegates the quote body to the service', async () => {
    const quote = { totalInCents: 13078500 };
    const service = { execute: jest.fn().mockResolvedValue(quote) };
    const controller = new QuoteCheckoutController(service as never);
    const body = {
      items: [{ productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a', quantity: 1 }],
      cityDaneCode: '05001',
    };

    await expect(controller.execute(body)).resolves.toEqual(quote);
    expect(service.execute).toHaveBeenCalledWith(body);
  });
});
