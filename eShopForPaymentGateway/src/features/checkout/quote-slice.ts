import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiClientError, apiPost } from '../../infrastructure/http/api-client';
import { RequestStatus } from '../../shared/request-status';
import type { QuoteBreakdown, QuoteRequest } from './quote-types';

type QuoteState = {
  status: RequestStatus;
  quote: QuoteBreakdown | null;
  message: string;
};

const initialState: QuoteState = {
  status: RequestStatus.idle,
  quote: null,
  message: '',
};

const fallbackMessage = 'No pudimos completar la operación. Intenta más tarde.';

export const loadQuote = createAsyncThunk(
  'quote/load',
  async (request: QuoteRequest, { rejectWithValue }) => {
    try {
      return await apiPost<QuoteBreakdown>('/api/v1/checkouts/quote', request);
    } catch (error) {
      const message =
        error instanceof ApiClientError ? error.message : fallbackMessage;
      return rejectWithValue(message);
    }
  },
);

const quoteSlice = createSlice({
  name: 'quote',
  initialState,
  reducers: {
    clearQuote(state) {
      state.status = RequestStatus.idle;
      state.quote = null;
      state.message = '';
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadQuote.pending, (state) => {
        state.status = RequestStatus.loading;
        state.quote = null;
        state.message = '';
      })
      .addCase(loadQuote.fulfilled, (state, action) => {
        state.status = RequestStatus.ready;
        state.quote = action.payload;
      })
      .addCase(loadQuote.rejected, (state, action) => {
        state.status = RequestStatus.error;
        state.quote = null;
        state.message =
          typeof action.payload === 'string'
            ? action.payload
            : fallbackMessage;
      });
  },
});

export const { clearQuote } = quoteSlice.actions;
export const quoteReducer = quoteSlice.reducer;
