import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import { CheckoutStep } from './checkout-step';
import type { DeliveryDetails } from './checkout-types';

export { CheckoutStep };

type CheckoutState = {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
  delivery: DeliveryDetails | null;
};

const initialState: CheckoutState = {
  step: CheckoutStep.product,
  productId: null,
  quantity: 1,
  delivery: null,
};

const checkoutSlice = createSlice({
  name: 'checkout',
  initialState,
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
    saveDelivery(state, action: PayloadAction<DeliveryDetails>) {
      state.delivery = action.payload;
      state.step = CheckoutStep.summary;
    },
  },
});

export const { setQuantity, startDelivery, closeDelivery, saveDelivery } =
  checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
