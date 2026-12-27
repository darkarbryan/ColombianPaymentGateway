import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { DeliveryDetails } from './checkout-types';

export type CheckoutStep = 'product' | 'delivery' | 'summary';

type CheckoutState = {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
  delivery: DeliveryDetails | null;
};

const initialState: CheckoutState = {
  step: 'product',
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
      state.step = 'delivery';
    },
    closeDelivery(state) {
      state.step = 'product';
    },
    saveDelivery(state, action: PayloadAction<DeliveryDetails>) {
      state.delivery = action.payload;
      state.step = 'summary';
    },
  },
});

export const { setQuantity, startDelivery, closeDelivery, saveDelivery } =
  checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
