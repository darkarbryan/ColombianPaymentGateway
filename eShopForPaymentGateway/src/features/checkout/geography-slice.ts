import { createAsyncThunk, createSlice } from '@reduxjs/toolkit';
import { ApiClientError, apiGet } from '../../infrastructure/http/api-client';
import { RequestStatus } from '../../shared/request-status';
import type { CityOption, DepartmentOption } from './checkout-types';

type GeographyState = {
  departmentsStatus: RequestStatus;
  citiesStatus: RequestStatus;
  departments: DepartmentOption[];
  cities: CityOption[];
  citiesDepartmentId: string | null;
  message: string;
};

const initialState: GeographyState = {
  departmentsStatus: RequestStatus.idle,
  citiesStatus: RequestStatus.idle,
  departments: [],
  cities: [],
  citiesDepartmentId: null,
  message: '',
};

const fallbackMessage = 'No pudimos completar la operación. Intenta más tarde.';

function safeMessage(error: unknown): string {
  return error instanceof ApiClientError ? error.message : fallbackMessage;
}

export const loadDepartments = createAsyncThunk(
  'geography/loadDepartments',
  async (_: void, { rejectWithValue }) => {
    try {
      return await apiGet<DepartmentOption[]>('/api/v1/departments');
    } catch (error) {
      return rejectWithValue(safeMessage(error));
    }
  },
);

export const loadCities = createAsyncThunk(
  'geography/loadCities',
  async (departmentId: string, { rejectWithValue }) => {
    try {
      const cities = await apiGet<CityOption[]>(
        `/api/v1/departments/${departmentId}/cities`,
      );
      return { departmentId, cities };
    } catch (error) {
      return rejectWithValue(safeMessage(error));
    }
  },
);

const geographySlice = createSlice({
  name: 'geography',
  initialState,
  reducers: {
    clearCities(state) {
      state.cities = [];
      state.citiesDepartmentId = null;
      state.citiesStatus = RequestStatus.idle;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loadDepartments.pending, (state) => {
        state.departmentsStatus = RequestStatus.loading;
        state.message = '';
      })
      .addCase(loadDepartments.fulfilled, (state, action) => {
        state.departmentsStatus = RequestStatus.ready;
        state.departments = action.payload;
      })
      .addCase(loadDepartments.rejected, (state, action) => {
        state.departmentsStatus = RequestStatus.error;
        state.message =
          typeof action.payload === 'string'
            ? action.payload
            : fallbackMessage;
      })
      .addCase(loadCities.pending, (state) => {
        state.citiesStatus = RequestStatus.loading;
        state.cities = [];
        state.message = '';
      })
      .addCase(loadCities.fulfilled, (state, action) => {
        state.citiesStatus = RequestStatus.ready;
        state.cities = action.payload.cities;
        state.citiesDepartmentId = action.payload.departmentId;
      })
      .addCase(loadCities.rejected, (state, action) => {
        state.citiesStatus = RequestStatus.error;
        state.cities = [];
        state.message =
          typeof action.payload === 'string'
            ? action.payload
            : fallbackMessage;
      });
  },
});

export const { clearCities } = geographySlice.actions;
export const geographyReducer = geographySlice.reducer;
