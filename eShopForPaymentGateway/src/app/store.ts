import { configureStore } from '@reduxjs/toolkit';
import { checkoutReducer } from '../features/checkout/checkout-slice';
import { geographyReducer } from '../features/checkout/geography-slice';
import { quoteReducer } from '../features/checkout/quote-slice';
import { healthReducer } from '../features/health/health-slice';
import { productsReducer } from '../features/products/products-slice';

export const store = configureStore({
  reducer: {
    health: healthReducer,
    products: productsReducer,
    checkout: checkoutReducer,
    geography: geographyReducer,
    quote: quoteReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
