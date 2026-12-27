import { jest } from '@jest/globals';
import {
  checkoutStorageKey,
  loadCheckoutProgress,
  saveCheckoutProgress,
} from './checkout-persistence';
import { checkoutInitialState, type CheckoutState } from './checkout-slice';
import { CheckoutStep } from './checkout-step';
import { emptyDeliveryDetails } from './checkout-types';

const delivery = {
  ...emptyDeliveryDetails,
  fullName: 'Ana Perez',
  email: 'ana@example.com',
  phoneNumber: '3001234567',
  legalId: '123456789',
  recipientName: 'Ana Perez',
  addressLine1: 'Calle 1 # 2-3',
  departmentId: '11111111-1111-4111-8111-111111111111',
  cityId: '87692436-593e-4f31-874a-6a86591aa1ca',
};

const progress: CheckoutState = {
  step: CheckoutStep.summary,
  productId: '8f3c1a2e-4b6d-4e91-9c0a-1f2e3d4c5b6a',
  quantity: 2,
  delivery,
  orderRequestKey: 'order-key-1',
  paymentReference: 'pay-ref-1',
};

describe('checkout persistence', () => {
  afterEach(() => {
    window.localStorage.clear();
  });

  it('round-trips the allowed checkout fields', () => {
    saveCheckoutProgress(progress);

    expect(loadCheckoutProgress()).toEqual(progress);
    expect(window.localStorage.getItem(checkoutStorageKey)).not.toMatch(
      /card|cvv|cvc|pan/i,
    );
  });

  it('clears storage when the checkout returns to the initial state', () => {
    saveCheckoutProgress(progress);
    saveCheckoutProgress(checkoutInitialState);

    expect(window.localStorage.getItem(checkoutStorageKey)).toBeNull();
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);
  });

  it('ignores stored card data and invalid payloads', () => {
    window.localStorage.setItem(
      checkoutStorageKey,
      JSON.stringify({ ...progress, cardNumber: '4242424242424242' }),
    );
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);

    window.localStorage.setItem(checkoutStorageKey, '{');
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);

    window.localStorage.setItem(
      checkoutStorageKey,
      JSON.stringify({ ...progress, step: 'payment' }),
    );
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);

    window.localStorage.setItem(
      checkoutStorageKey,
      JSON.stringify({ ...progress, step: CheckoutStep.summary, delivery: null }),
    );
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);

    window.localStorage.setItem(
      checkoutStorageKey,
      JSON.stringify({
        ...progress,
        step: CheckoutStep.delivery,
        productId: null,
      }),
    );
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);
  });

  it('keeps the in-memory checkout when storage throws', () => {
    const getItem = jest
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    expect(loadCheckoutProgress()).toEqual(checkoutInitialState);
    getItem.mockRestore();

    const setItem = jest
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('quota');
      });
    expect(() => saveCheckoutProgress(progress)).not.toThrow();
    setItem.mockRestore();
  });
});
