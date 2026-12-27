import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type CheckoutStep = 'product' | 'delivery';

type CheckoutState = {
  step: CheckoutStep;
  productId: string | null;
  quantity: number;
};

const initialState: CheckoutState = {
  step: 'product',
  productId: null,
  quantity: 1,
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
  },
});

export const { setQuantity, startDelivery } = checkoutSlice.actions;
export const checkoutReducer = checkoutSlice.reducer;
