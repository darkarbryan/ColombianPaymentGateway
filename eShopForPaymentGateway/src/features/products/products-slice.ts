import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiClientError, apiGet } from '../../infrastructure/http/api-client';
import { RequestStatus } from '../../shared/request-status';
import type { Product } from './product-types';

type ProductsState = {
  status: RequestStatus;
  product: Product | null;
  message: string;
};

const initialState: ProductsState = {
  status: RequestStatus.idle,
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
        state.status = RequestStatus.loading;
        state.product = null;
        state.message = '';
      })
      .addCase(loadProduct.fulfilled, (state, action) => {
        state.status = RequestStatus.ready;
        state.product = action.payload;
      })
      .addCase(loadProduct.rejected, (state, action) => {
        state.status = RequestStatus.error;
        state.message =
          typeof action.payload === 'string'
            ? action.payload
            : 'No pudimos completar la operación. Intenta más tarde.';
      });
  },
});

export const productsReducer = productsSlice.reducer;
