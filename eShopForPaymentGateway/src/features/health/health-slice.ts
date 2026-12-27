import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { apiGet } from '../../infrastructure/http/api-client';
import { healthMessages } from './health-messages';

export enum HealthStatus {
  idle = 'idle',
  checking = 'checking',
  ready = 'ready',
  serviceUnavailable = 'serviceUnavailable',
  providerUnavailable = 'providerUnavailable',
}

type HealthState = {
  status: HealthStatus;
  message: string;
};

const initialState: HealthState = {
  status: HealthStatus.idle,
  message: healthMessages.checking,
};

export const checkHealth = createAsyncThunk('health/check', async () => {
  try {
    await apiGet<{ status: 'ok' }>('/api/v1/health');
  } catch {
    return {
      status: HealthStatus.serviceUnavailable,
      message: healthMessages.serviceUnavailable,
    };
  }

  try {
    await apiGet<{ status: 'ok' }>('/api/v1/health/payment-gateway');
  } catch {
    return {
      status: HealthStatus.providerUnavailable,
      message: healthMessages.providerUnavailable,
    };
  }

  return { status: HealthStatus.ready, message: healthMessages.ready };
});

const healthSlice = createSlice({
  name: 'health',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(checkHealth.pending, (state) => {
        state.status = HealthStatus.checking;
        state.message = healthMessages.checking;
      })
      .addCase(checkHealth.fulfilled, (state, action) => {
        state.status = action.payload.status;
        state.message = action.payload.message;
      });
  },
});

export const healthReducer = healthSlice.reducer;
