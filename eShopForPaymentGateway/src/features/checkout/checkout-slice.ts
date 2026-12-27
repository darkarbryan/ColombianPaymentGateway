import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { CheckoutStep } from './checkout-step';
import type { DeliveryDetails } from './checkout-types';

export { CheckoutStep };

export type CheckoutState = {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
  delivery: DeliveryDetails | null;
  orderRequestKey: string | null;
  paymentReference: string | null;
};

export const checkoutInitialState: CheckoutState = {
  step: CheckoutStep.product,
  productId: null,
  quantity: 1,
  delivery: null,
  orderRequestKey: null,
  paymentReference: null,
};

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState: checkoutInitialState,
  reducers: {
    setQuantity(state, action: PayloadAction<number>) {
      state.quantity = action.payload;
    },
    startDelivery(
      state,
      action: PayloadAction<{ productId: string; quantity: number }>,
    ) {
      state.productId = action.payload.productId;
      state.quantity = action.payload.quantity;
      state.step = CheckoutStep.delivery;
    },
    closeDelivery(state) {
      state.step = CheckoutStep.product;
    },
    saveDeliveryDraft(state, action: PayloadAction<DeliveryDetails>) {
      state.delivery = action.payload;
    },
    saveDelivery(state, action: PayloadAction<DeliveryDetails>) {
      state.delivery = action.payload;
      state.step = CheckoutStep.summary;
    },
    rememberOrderRequestKey(state, action: PayloadAction<string>) {
      state.orderRequestKey = action.payload;
    },
    rememberCheckout(
      state,
      action: PayloadAction<{ orderRequestKey: string; paymentReference: string }>,
    ) {
      state.orderRequestKey = action.payload.orderRequestKey;
      state.paymentReference = action.payload.paymentReference;
    },
    resetCheckout() {
      return checkoutInitialState;
    },
  },
});

export const {
  setQuantity,
  startDelivery,
  closeDelivery,
  saveDeliveryDraft,
  saveDelivery,
  rememberOrderRequestKey,
  rememberCheckout,
  resetCheckout,
} = checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
