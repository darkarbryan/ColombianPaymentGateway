import { configureStore } from '@reduxjs/toolkit';
import {
  loadCheckoutProgress,
  saveCheckoutProgress,
} from '../features/checkout/checkout-persistence';
import { checkoutReducer } from '../features/checkout/checkout-slice';
import { geographyReducer } from '../features/checkout/geography-slice';
import { quoteReducer } from '../features/checkout/quote-slice';
import { healthReducer } from '../features/health/health-slice';
import { productsReducer } from '../features/products/products-slice';

const reducer = {
  health: healthReducer,
  products: productsReducer,
  checkout: checkoutReducer,
  geography: geographyReducer,
  quote: quoteReducer,
};

/** Builds the app store and optionally hydrates and persists checkout progress. */
export function createAppStore(options?: { persistCheckout?: boolean }) {
  const persistCheckout = options?.persistCheckout ?? false;
  const store = configureStore({
    reducer,
    preloadedState: persistCheckout
      ? { checkout: loadCheckoutProgress() }
      : undefined,
  });

  if (persistCheckout) {
    store.subscribe(() => {
      saveCheckoutProgress(store.getState().checkout);
    });
  }

  return store;
}

export const store = createAppStore({ persistCheckout: true });

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
