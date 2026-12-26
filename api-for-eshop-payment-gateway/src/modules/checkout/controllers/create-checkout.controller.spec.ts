import { jest } from '@jest/globals';
import { CreateCheckoutController } from './create-checkout.controller';

describe('CreateCheckoutController', () => {
  it('returns 201 for a new checkout and 200 for a replay', async () => {
    const checkout = { reference: 'ref-1' };
    const service = {
      execute: jest
        .fn()
        .mockResolvedValueOnce({ created: true, checkout })
        .mockResolvedValueOnce({ created: false, checkout }),
    };
    const controller = new CreateCheckoutController(service as never);
    const response = { status: jest.fn() };
    const body = { orderRequestKey: 'key' };

    await expect(
      controller.execute(body as never, response as never),
    ).resolves.toEqual(checkout);
    expect(response.status).toHaveBeenCalledWith(201);

    await controller.execute(body as never, response as never);
    expect(response.status).toHaveBeenCalledWith(200);
  });
});
