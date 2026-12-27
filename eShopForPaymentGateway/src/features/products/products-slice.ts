import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiClientError, apiGet } from '../../infrastructure/http/api-client';
import type { Product } from './product-types';

type ProductsState = {
  status: 'idle' | 'loading' | 'ready' | 'error';
  product: Product | null;
  message: string;
};

const initialState: ProductsState = {
  status: 'idle',
  product: null,
  message: '',
};

export const loadProduct = createAsyncThunk(
  'products/load',
  async (productId: string, { rejectWithValue }) => {
    try {
      return await apiGet<Product>(`/api/v1/products/${productId}`);
    } catch (error) {
      const message =
        error instanceof ApiClientError
          ? error.message
          : 'No pudimos completar la operación. Intenta más tarde.';
      return rejectWithValue(message);
    }
  },
);

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(loadProduct.pending, (state) => {
        state.status = 'loading';
        state.product = null;
        state.message = '';
      })
      .addCase(loadProduct.fulfilled, (state, action) => {
        state.status = 'ready';
        state.product = action.payload;
      })
      .addCase(loadProduct.rejected, (state, action) => {
        state.status = 'error';
        state.message =
          typeof action.payload === 'string'
            ? action.payload
            : 'No pudimos completar la operación. Intenta más tarde.';
      });
  },
});

export const productsReducer = productsSlice.reducer;
