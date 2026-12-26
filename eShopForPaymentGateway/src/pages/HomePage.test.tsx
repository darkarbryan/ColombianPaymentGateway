import { jest } from '@jest/globals';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { configureStore } from '@reduxjs/toolkit';
import { healthReducer } from '../features/health/health-slice';
import { healthMessages } from '../features/health/health-messages';
import { HomePage } from './HomePage';

function renderHome() {
  const store = configureStore({ reducer: { health: healthReducer } });
  return render(
    <Provider store={store}>
      <HomePage />
    </Provider>,
  );
}

describe('HomePage', () => {
  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('shows the ready message when both health checks succeed', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: true,
        json: async () => ({ status: 'ok' }),
      } as Response),
    ) as typeof fetch;

    renderHome();

    expect(await screen.findByText(healthMessages.ready)).toBeInTheDocument();
  });

  it('shows the service message when our health check fails', async () => {
    global.fetch = jest.fn(async () =>
      Promise.resolve({
        ok: false,
        status: 503,
        json: async () => ({
          code: 'SERVICE_UNAVAILABLE',
          message: healthMessages.serviceUnavailable,
          correlationId: 'corr-1',
        }),
      } as Response),
    ) as typeof fetch;

    renderHome();

    expect(
      await screen.findByText(healthMessages.serviceUnavailable),
    ).toBeInTheDocument();
  });

  it('shows the provider message when the payment gateway health check fails', async () => {
    global.fetch = jest.fn(async (input: RequestInfo | URL) => {
      const url = String(input);
      if (url.endsWith('/api/v1/health')) {
        return {
          ok: true,
          json: async () => ({ status: 'ok' }),
        } as Response;
      }
      return {
        ok: false,
        status: 503,
        json: async () => ({
          code: 'PAYMENT_PROVIDER_UNAVAILABLE',
          message: healthMessages.providerUnavailable,
          correlationId: 'corr-2',
        }),
      } as Response;
    }) as typeof fetch;

    renderHome();

    expect(
      await screen.findByText(healthMessages.providerUnavailable),
    ).toBeInTheDocument();
  });
});
