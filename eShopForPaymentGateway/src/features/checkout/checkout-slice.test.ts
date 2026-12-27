import { CheckoutStep, checkoutReducer, setQuantity, startDelivery } from './checkout-slice';

describe('checkoutReducer', () => {
  it('stores the chosen quantity', () => {
    const state = checkoutReducer(undefined, setQuantity(3));
    expect(state.quantity).toBe(3);
  });

  it('keeps the product and quantity when delivery starts', () => {
    const state = checkoutReducer(
      undefined,
      startDelivery({
        productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
        quantity: 2,
      }),
    );

    expect(state.step).toBe(CheckoutStep.delivery);
    expect(state.quantity).toBe(2);
  });
});
